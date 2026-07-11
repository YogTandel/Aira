import { ActivityType, type PresenceStatusData } from 'discord.js';
import { eq } from 'drizzle-orm';

import { env } from '@/config/env';
import { db } from '@/db';
import { botPresence } from '@/db/schema';
import { logger } from '@/utils/logger';

const PRESENCE_ID = 'global';
export const DEFAULT_STATUS_ROTATE_MS = 20_000;
export const MIN_STATUS_ROTATE_MS = 10_000;
export const MAX_STATUS_ROTATE_MS = 300_000;
export const MAX_STATUS_MESSAGES = 15;

export type StoredActivityType = 'playing' | 'watching' | 'listening' | 'competing';
export type PresenceMode = 'custom' | 'activity';

export type ActivityEntry = {
  type: StoredActivityType;
  text: string;
  state?: string;
  raw: string;
};

export type PresencePatch = {
  onlineStatus?: PresenceStatusData;
  activityType?: StoredActivityType | null;
  activityText?: string | null;
  customStatus?: string | null;
  statusMessages?: string[] | null;
  statusRotateEnabled?: boolean;
  statusRotateMs?: number;
  statusIndex?: number;
  activityMessages?: string[] | null;
  activityRotateEnabled?: boolean;
  activityRotateMs?: number;
  activityIndex?: number;
  presenceMode?: PresenceMode;
};

export const ACTIVITY_TYPE_VALUES: Record<
  StoredActivityType,
  ActivityType.Playing | ActivityType.Watching | ActivityType.Listening | ActivityType.Competing
> = {
  playing: ActivityType.Playing,
  watching: ActivityType.Watching,
  listening: ActivityType.Listening,
  competing: ActivityType.Competing,
};

export const ACTIVITY_TYPE_LABELS: Record<StoredActivityType, string> = {
  playing: 'Playing',
  watching: 'Watching',
  listening: 'Listening to',
  competing: 'Competing in',
};

const ACTIVITY_ENTRY_RE = /^(playing|watching|listening|competing):(.*)$/i;
const LEGACY_ANY_RE = /^(playing|watching|listening|competing|custom):(.*)$/i;

export function isStoredActivityType(value: string): value is StoredActivityType {
  return value === 'playing' || value === 'watching' || value === 'listening' || value === 'competing';
}

export function encodeActivityEntry(
  type: StoredActivityType,
  text: string,
  state?: string | null,
): string {
  const clean = text.trim().slice(0, 128);
  const extra = state?.trim().slice(0, 128);
  if (extra) return `${type}:${clean}||${extra}`;
  return `${type}:${clean}`;
}

export function parseActivityEntry(raw: string): ActivityEntry | null {
  const trimmed = raw.trim();
  const match = trimmed.match(ACTIVITY_ENTRY_RE);
  if (!match) return null;

  const type = match[1].toLowerCase() as StoredActivityType;
  const rest = match[2].trim();
  const sep = rest.indexOf('||');
  if (sep >= 0) {
    return {
      type,
      text: rest.slice(0, sep).trim(),
      state: rest.slice(sep + 2).trim() || undefined,
      raw: trimmed,
    };
  }
  return { type, text: rest, raw: trimmed };
}

export function formatActivityPreview(entry: ActivityEntry, client: any): string {
  const text = resolveStatusTemplate(entry.text, client);
  const state = entry.state ? resolveStatusTemplate(entry.state, client) : '';
  const label = ACTIVITY_TYPE_LABELS[entry.type];
  return state ? `${label} · ${text} · ${state}` : `${label} · ${text}`;
}

export async function getPresenceSettings() {
  const rows = await db.select().from(botPresence).where(eq(botPresence.id, PRESENCE_ID)).limit(1);
  return rows[0] ?? null;
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((s): s is string => typeof s === 'string' && !!s.trim())
    : [];
}

/**
 * Split legacy mixed status_messages into custom + activity queues once.
 * Custom queue stores plain text templates only.
 */
export async function ensurePresenceQueues(): Promise<{
  custom: string[];
  activity: string[];
}> {
  const settings = await getPresenceSettings();
  if (!settings) return { custom: [], activity: [] };

  let custom = asStringList(settings.statusMessages);
  let activity = asStringList(settings.activityMessages);

  // Migrate mixed entries out of status_messages
  const movedActivity: string[] = [];
  const keptCustom: string[] = [];
  let changed = false;

  for (const raw of custom) {
    const legacy = raw.match(LEGACY_ANY_RE);
    if (legacy) {
      const type = legacy[1].toLowerCase();
      const rest = legacy[2].trim();
      if (type === 'custom') {
        keptCustom.push(rest);
        if (raw !== rest) changed = true;
      } else if (isStoredActivityType(type)) {
        movedActivity.push(`${type}:${rest}`);
        changed = true;
      } else {
        keptCustom.push(raw);
      }
    } else {
      keptCustom.push(raw);
    }
  }

  if (movedActivity.length) {
    activity = [...activity, ...movedActivity.filter((a) => !activity.includes(a))];
  }

  if (!keptCustom.length && settings.customStatus?.trim()) {
    keptCustom.push(settings.customStatus.trim());
    changed = true;
  }

  if (
    !activity.length &&
    settings.activityType &&
    settings.activityText &&
    isStoredActivityType(settings.activityType)
  ) {
    activity = [encodeActivityEntry(settings.activityType, settings.activityText)];
    changed = true;
  }

  if (changed || keptCustom.length !== custom.length) {
    await savePresenceSettings({
      statusMessages: keptCustom.length ? keptCustom : null,
      activityMessages: activity.length ? activity : null,
      statusIndex: 0,
      activityIndex: 0,
    });
  }

  return { custom: keptCustom, activity };
}

export async function ensureStatusMessages(): Promise<string[]> {
  const { custom } = await ensurePresenceQueues();
  return custom;
}

export async function ensureActivityMessages(): Promise<string[]> {
  const { activity } = await ensurePresenceQueues();
  return activity;
}

export async function ensureActivityEntries(): Promise<ActivityEntry[]> {
  const raw = await ensureActivityMessages();
  return raw.map(parseActivityEntry).filter((e): e is ActivityEntry => !!e);
}

export async function savePresenceSettings(patch: PresencePatch) {
  const existing = await getPresenceSettings();

  await db
    .insert(botPresence)
    .values({
      id: PRESENCE_ID,
      onlineStatus: patch.onlineStatus ?? existing?.onlineStatus ?? 'online',
      activityType:
        patch.activityType !== undefined ? patch.activityType : (existing?.activityType ?? null),
      activityText:
        patch.activityText !== undefined ? patch.activityText : (existing?.activityText ?? null),
      customStatus:
        patch.customStatus !== undefined ? patch.customStatus : (existing?.customStatus ?? null),
      statusMessages:
        patch.statusMessages !== undefined
          ? patch.statusMessages
          : (existing?.statusMessages ?? null),
      statusRotateEnabled:
        patch.statusRotateEnabled ?? existing?.statusRotateEnabled ?? true,
      statusRotateMs: patch.statusRotateMs ?? existing?.statusRotateMs ?? DEFAULT_STATUS_ROTATE_MS,
      statusIndex: patch.statusIndex ?? existing?.statusIndex ?? 0,
      activityMessages:
        patch.activityMessages !== undefined
          ? patch.activityMessages
          : (existing?.activityMessages ?? null),
      activityRotateEnabled:
        patch.activityRotateEnabled ?? existing?.activityRotateEnabled ?? true,
      activityRotateMs:
        patch.activityRotateMs ?? existing?.activityRotateMs ?? DEFAULT_STATUS_ROTATE_MS,
      activityIndex: patch.activityIndex ?? existing?.activityIndex ?? 0,
      presenceMode: patch.presenceMode ?? (existing?.presenceMode as PresenceMode) ?? 'custom',
      updatedAt: new Date().toISOString(),
    })
    .onConflictDoUpdate({
      target: botPresence.id,
      set: {
        ...(patch.onlineStatus !== undefined ? { onlineStatus: patch.onlineStatus } : {}),
        ...(patch.activityType !== undefined ? { activityType: patch.activityType } : {}),
        ...(patch.activityText !== undefined ? { activityText: patch.activityText } : {}),
        ...(patch.customStatus !== undefined ? { customStatus: patch.customStatus } : {}),
        ...(patch.statusMessages !== undefined ? { statusMessages: patch.statusMessages } : {}),
        ...(patch.statusRotateEnabled !== undefined
          ? { statusRotateEnabled: patch.statusRotateEnabled }
          : {}),
        ...(patch.statusRotateMs !== undefined ? { statusRotateMs: patch.statusRotateMs } : {}),
        ...(patch.statusIndex !== undefined ? { statusIndex: patch.statusIndex } : {}),
        ...(patch.activityMessages !== undefined
          ? { activityMessages: patch.activityMessages }
          : {}),
        ...(patch.activityRotateEnabled !== undefined
          ? { activityRotateEnabled: patch.activityRotateEnabled }
          : {}),
        ...(patch.activityRotateMs !== undefined
          ? { activityRotateMs: patch.activityRotateMs }
          : {}),
        ...(patch.activityIndex !== undefined ? { activityIndex: patch.activityIndex } : {}),
        ...(patch.presenceMode !== undefined ? { presenceMode: patch.presenceMode } : {}),
        updatedAt: new Date().toISOString(),
      },
    });
}

export function countApproxUsers(client: any): number {
  let total = 0;
  for (const guild of client.guilds.cache.values()) {
    total += guild.memberCount ?? 0;
  }
  return total;
}

export function resolveStatusTemplate(template: string, client: any): string {
  const servers = client.guilds?.cache?.size ?? 0;
  const users = countApproxUsers(client);
  const prefix = env.PREFIX || '!';

  return template
    .replaceAll('{servers}', String(servers))
    .replaceAll('{users}', String(users))
    .replaceAll('{members}', String(users))
    .replaceAll('{prefix}', prefix)
    .replaceAll('{help}', `${prefix}help`)
    .trim()
    .slice(0, 128);
}

function buildCustomActivity(text: string, client: any) {
  return {
    name: 'Custom Status',
    type: ActivityType.Custom,
    state: resolveStatusTemplate(text, client),
  };
}

function buildRichActivity(entry: ActivityEntry, client: any) {
  const name = resolveStatusTemplate(entry.text, client);
  const state = entry.state ? resolveStatusTemplate(entry.state, client) : undefined;
  return {
    name,
    type: ACTIVITY_TYPE_VALUES[entry.type],
    ...(state ? { state } : {}),
  };
}

/**
 * Apply both layers at once:
 * - Custom status → grey text under the name (member list)
 * - Rich activity → Playing/Watching/Listening on the open profile
 */
export async function applyStoredPresence(
  client: any,
  options?: {
    advanceCustom?: boolean;
    advanceActivity?: boolean;
    /** @deprecated ignored — both layers apply together */
    advance?: boolean;
    mode?: PresenceMode;
  },
) {
  if (!client?.user) {
    logger.warn('[Presence] Cannot apply — client.user is missing');
    return;
  }

  const settings = await getPresenceSettings();
  if (!settings) {
    logger.info('[Presence] No stored presence row — skipping');
    return;
  }

  const customList = asStringList(settings.statusMessages);
  const activityRaw = asStringList(settings.activityMessages);
  const activityList = activityRaw
    .map(parseActivityEntry)
    .filter((e): e is ActivityEntry => !!e);

  let customIndex = Math.max(0, settings.statusIndex ?? 0);
  let activityIndex = Math.max(0, settings.activityIndex ?? 0);

  const advanceCustom =
    options?.advanceCustom === true ||
    (options?.advance === true && (options.mode === 'custom' || !options.mode));
  const advanceActivity =
    options?.advanceActivity === true ||
    (options?.advance === true && options.mode === 'activity');

  const patch: PresencePatch = {};

  if (customList.length) {
    if (advanceCustom) {
      customIndex = (customIndex + 1) % customList.length;
      patch.statusIndex = customIndex;
    } else if (customIndex >= customList.length) {
      customIndex = 0;
      patch.statusIndex = 0;
    }
  }

  if (activityList.length) {
    if (advanceActivity) {
      activityIndex = (activityIndex + 1) % activityList.length;
      patch.activityIndex = activityIndex;
    } else if (activityIndex >= activityList.length) {
      activityIndex = 0;
      patch.activityIndex = 0;
    }
  }

  if (Object.keys(patch).length) {
    await savePresenceSettings(patch);
  }

  const customText =
    customList[customIndex] ?? settings.customStatus?.trim() ?? null;
  const activityEntry = activityList[activityIndex] ?? null;

  const activities: {
    name: string;
    type: ActivityType;
    state?: string;
  }[] = [];

  // Custom status first (grey text under name). Rich activity second (open profile).
  // Both are sent; Discord clients that support multiple will show them separately.
  if (customText) {
    activities.push(buildCustomActivity(customText, client));
  }
  if (activityEntry) {
    activities.push(buildRichActivity(activityEntry, client));
  }

  const status = (settings.onlineStatus || 'online') as PresenceStatusData;
  client.user.setPresence({
    status,
    activities,
  });

  logger.info(
    `[Presence] status=${status} custom=${customText ? resolveStatusTemplate(customText, client) : 'none'} rich=${
      activityEntry ? formatActivityPreview(activityEntry, client) : 'none'
    }`,
  );
}
