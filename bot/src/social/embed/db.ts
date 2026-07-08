import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { socialEmbedSettings } from '@/db/schema';

export async function getEmbedSettings(guildId: string) {
  const rows = await db
    .select()
    .from(socialEmbedSettings)
    .where(eq(socialEmbedSettings.guildId, guildId))
    .limit(1);

  if (rows[0]) return rows[0];

  return {
    guildId,
    embedEnabled: true,
    suppressOriginal: true,
    updatedAt: new Date().toISOString(),
  };
}

export async function setEmbedEnabled(guildId: string, enabled: boolean) {
  const now = new Date().toISOString();
  await db
    .insert(socialEmbedSettings)
    .values({
      guildId,
      embedEnabled: enabled,
      suppressOriginal: true,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: socialEmbedSettings.guildId,
      set: { embedEnabled: enabled, updatedAt: now },
    });
}

export async function isEmbedEnabledForGuild(guildId: string): Promise<boolean> {
  const settings = await getEmbedSettings(guildId);
  return settings.embedEnabled !== false;
}
