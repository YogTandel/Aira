import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { jailSettings } from '@/db/schema';

export async function getJailSetup(guild: any) {
  const [settings] = await db.select().from(jailSettings).where(eq(jailSettings.guildId, guild.id));

  /**
   * NOT SETUP IN DB
   */
  if (!settings || !settings.jailRoleId || !settings.jailChannelId) {
    return null;
  }

  /**
   * FETCH FROM CACHE USING IDS
   */
  const role = guild.roles.cache.get(settings.jailRoleId);
  const channel = guild.channels.cache.get(settings.jailChannelId);

  /**
   * ❌ INVALID (DELETED / MISSING)
   */
  if (!role || !channel) {
    return null;
  }

  return { role, channel };
}
