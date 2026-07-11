import { ActivityType, type PresenceStatusData } from 'discord.js';
import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { botPresence } from '@/db/schema';
import { logger } from '@/utils/logger';

const PRESENCE_ID = 'global';

export type StoredActivityType = 'playing' | 'watching' | 'listening' | 'competing';

export type PresencePatch = {
  onlineStatus?: PresenceStatusData;
  activityType?: StoredActivityType | null;
  activityText?: string | null;
  customStatus?: string | null;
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

export async function getPresenceSettings() {
  const rows = await db.select().from(botPresence).where(eq(botPresence.id, PRESENCE_ID)).limit(1);
  return rows[0] ?? null;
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
      updatedAt: new Date().toISOString(),
    })
    .onConflictDoUpdate({
      target: botPresence.id,
      set: {
        ...(patch.onlineStatus !== undefined ? { onlineStatus: patch.onlineStatus } : {}),
        ...(patch.activityType !== undefined ? { activityType: patch.activityType } : {}),
        ...(patch.activityText !== undefined ? { activityText: patch.activityText } : {}),
        ...(patch.customStatus !== undefined ? { customStatus: patch.customStatus } : {}),
        updatedAt: new Date().toISOString(),
      },
    });
}

export async function applyStoredPresence(client: any) {
  if (!client?.user) {
    logger.warn('[Presence] Cannot apply — client.user is missing');
    return;
  }

  const settings = await getPresenceSettings();
  if (!settings) {
    logger.info('[Presence] No stored presence row — skipping');
    return;
  }

  const activities: {
    name: string;
    type: ActivityType;
    state?: string;
  }[] = [];

  // Custom status: Discord shows `state`, not `name`
  const custom = settings.customStatus?.trim();
  if (custom) {
    activities.push({
      name: 'Custom Status',
      type: ActivityType.Custom,
      state: custom,
    });
  } else if (
    settings.activityType &&
    settings.activityText &&
    settings.activityType in ACTIVITY_TYPE_VALUES
  ) {
    activities.push({
      name: settings.activityText,
      type: ACTIVITY_TYPE_VALUES[settings.activityType as StoredActivityType],
    });
  }

  const status = (settings.onlineStatus || 'online') as PresenceStatusData;

  client.user.setPresence({
    status,
    activities,
  });

  logger.info(
    `[Presence] Applied status=${status} custom=${custom ?? 'none'} activities=${activities.length}`,
  );
}
