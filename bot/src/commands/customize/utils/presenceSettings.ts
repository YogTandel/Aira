import { ActivityType, PresenceStatusData } from 'discord.js';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { botPresence } from '@/db/schema';

const PRESENCE_ID = 'global';

export type StoredActivityType = 'playing' | 'watching' | 'listening' | 'competing';

export type PresencePatch = {
  onlineStatus?: PresenceStatusData;
  activityType?: StoredActivityType | null;
  activityText?: string | null;
  customStatus?: string | null;
};

export const ACTIVITY_TYPE_VALUES: Record<StoredActivityType, ActivityType.Playing | ActivityType.Watching | ActivityType.Listening | ActivityType.Competing> = {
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
  await db
    .insert(botPresence)
    .values({
      id: PRESENCE_ID,
      onlineStatus: patch.onlineStatus ?? 'online',
      activityType: patch.activityType,
      activityText: patch.activityText,
      customStatus: patch.customStatus,
      updatedAt: new Date().toISOString(),
    })
    .onConflictDoUpdate({
      target: botPresence.id,
      set: {
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    });
}

export async function applyStoredPresence(client: any) {
  const settings = await getPresenceSettings();
  if (!settings) return;

  const activities: any[] = [];

  if (settings.customStatus) {
    activities.push({
      name: settings.customStatus,
      state: settings.customStatus,
      type: ActivityType.Custom,
    });
  }

  if (
    settings.activityType &&
    settings.activityText &&
    settings.activityType in ACTIVITY_TYPE_VALUES
  ) {
    activities.push({
      name: settings.activityText,
      type: ACTIVITY_TYPE_VALUES[settings.activityType as StoredActivityType],
    });
  }

  client.user.setPresence({
    status: (settings.onlineStatus || 'online') as PresenceStatusData,
    activities,
  });
}
