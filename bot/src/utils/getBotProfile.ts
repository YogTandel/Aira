import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { logger } from '@/utils/logger';
import { botProfiles } from '@/db/schema';

/**
 * Get bot profile for a guild
 */
export async function getBotProfile(guildId: string) {
  try {
    const [profile] = await db
      .select()
      .from(botProfiles)
      .where(eq(botProfiles.guildId, guildId))
      .limit(1);

    return profile ?? null;
  } catch (err) {
    logger.error('getBotProfile error:', err);
    return null;
  }
}

/**
 * Get best avatar (custom → fallback bot)
 */
export function getBotAvatar(client: any, profile?: any) {
  if (profile?.avatarUrl && profile.avatarUrl.startsWith('http')) {
    return profile.avatarUrl;
  }

  return client.user.displayAvatarURL({ size: 512 });
}

/**
 * Get best banner (custom → null)
 */
export function getBotBanner(profile?: any) {
  if (profile?.bannerUrl && profile.bannerUrl.startsWith('http')) {
    return profile.bannerUrl;
  }

  return null;
}
