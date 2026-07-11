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
export type RotateActivityType = StoredActivityType | 'custom';

export type StatusEntry = {
  type: RotateActivityType;
  text: string;
  /** Optional second line (e.g. site URL under Playing) */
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

export const ROTATE_TYPE_LABELS: Record<RotateActivityType, string> = {
  custom: 'Custom',
  playing: 'Playing',
  watching: 'Watching',
  listening: 'Listening to',
  competing: 'Competing in',
};

const ENTRY_RE =
  /^(playing|watching|listening|competing|custom):(.*)$/i;

export function isRotateActivityType(value: string): value is RotateActivityType {
  return (
    value === 'custom' ||
    value === 'playing' ||
    value === 'watching' ||
    value === 'listening' ||
    value === 'competing'
  );
}

/** Encode a rotator slot. Optional state: `playing:text||state`. */
export function encodeStatusEntry(
  type: RotateActivityType,
  text: string,
  state?: string | null,
): string {
  const clean = text.trim().slice(0, 128);
  const extra = state?.trim().slice(0, 128);
  if (extra) return `${type}:${clean}||${extra}`;
  return `${type}:${clean}`;
}

export function parseStatusEntry(raw: string): StatusEntry {
  const trimmed = raw.trim();
  const match = trimmed.match(ENTRY_RE);
  if (!match) {
    return { type: 'custom', text: trimmed, raw: trimmed };
  }

  const type = match[1].toLowerCase() as RotateActivityType;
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

export function formatEntryPreview(entry: StatusEntry, client: any): string {
  const text = resolveStatusTemplate(entry.text, client);
  const state = entry.state ? resolveStatusTemplate(entry.state, client) : '';
  const label = ROTATE_TYPE_LABELS[entry.type];
  return state ? `${label} · ${text} · ${state}` : `${label} · ${text}`;
}

export async function getPresenceSettings() {
  const rows = await db.select().from(botPresence).where(eq(botPresence.id, PRESENCE_ID)).limit(1);
  return rows[0] ?? null;
}

/** Ensure legacy custom_status is mirrored into status_messages. */
export async function ensureStatusMessages(): Promise<string[]> {
  const settings = await getPresenceSettings();
  if (!settings) return [];

  const list = Array.isArray(settings.statusMessages)
    ? settings.statusMessages.filter((s) => typeof s === 'string' && s.trim())
    : [];

  if (list.length) return list;

  const legacyCustom = settings.customStatus?.trim();
  if (legacyCustom) {
    const encoded = encodeStatusEntry('custom', legacyCustom);
    await savePresenceSettings({ statusMessages: [encoded], statusIndex: 0 });
    return [encoded];
  }

  if (
    settings.activityType &&
    settings.activityText &&
    isRotateActivityType(settings.activityType) &&
    settings.activityType !== 'custom'
  ) {
    const encoded = encodeStatusEntry(
      settings.activityType as StoredActivityType,
      settings.activityText,
    );
    await savePresenceSettings({ statusMessages: [encoded], statusIndex: 0 });
    return [encoded];
  }

  return [];
}

export async function ensureStatusEntries(): Promise<StatusEntry[]> {
  const raw = await ensureStatusMessages();
  return raw.map(parseStatusEntry);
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

/** Replace dynamic fields in a status template. */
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

function buildActivityFromEntry(entry: StatusEntry, client: any) {
  const name = resolveStatusTemplate(entry.text, client);
  const state = entry.state ? resolveStatusTemplate(entry.state, client) : undefined;

  if (entry.type === 'custom') {
    return {
      name: 'Custom Status',
      type: ActivityType.Custom,
      state: name,
    };
  }

  return {
    name,
    type: ACTIVITY_TYPE_VALUES[entry.type],
    ...(state ? { state } : {}),
  };
}

export async function applyStoredPresence(client: any, options?: { advance?: boolean }) {
  if (!client?.user) {
    logger.warn('[Presence] Cannot apply — client.user is missing');
    return;
  }

  const settings = await getPresenceSettings();
  if (!settings) {
    logger.info('[Presence] No stored presence row — skipping');
    return;
  }

  let messages = Array.isArray(settings.statusMessages)
    ? settings.statusMessages.filter((s) => typeof s === 'string' && s.trim())
    : [];

  if (!messages.length && settings.customStatus?.trim()) {
    messages = [encodeStatusEntry('custom', settings.customStatus.trim())];
  }

  if (
    !messages.length &&
    settings.activityType &&
    settings.activityText &&
    isRotateActivityType(settings.activityType) &&
    settings.activityType !== 'custom'
  ) {
    messages = [encodeStatusEntry(settings.activityType, settings.activityText)];
  }

  let index = Math.max(0, settings.statusIndex ?? 0);
  if (messages.length) {
    if (options?.advance) {
      index = (index + 1) % messages.length;
      await savePresenceSettings({ statusIndex: index });
    } else if (index >= messages.length) {
      index = 0;
      await savePresenceSettings({ statusIndex: 0 });
    }
  }

  const activities: {
    name: string;
    type: ActivityType;
    state?: string;
  }[] = [];

  let logLabel = 'none';

  if (messages.length) {
    const entry = parseStatusEntry(messages[index]!);
    activities.push(buildActivityFromEntry(entry, client));
    logLabel = formatEntryPreview(entry, client);
  }

  const status = (settings.onlineStatus || 'online') as PresenceStatusData;

  client.user.setPresence({
    status,
    activities,
  });

  logger.info(
    `[Presence] Applied status=${status} activity=${logLabel} idx=${index}/${messages.length}`,
  );
}
