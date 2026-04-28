import { PermissionFlagsBits } from 'discord.js';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import { env } from '@/config/env';

/**
 * GLOBAL ACCESS CHECK
 */
export async function hasSystemAccess(guild: any, member: any, userId: string) {
  /**
   * DEV
   */
  if (env.DEVS_IDS.includes(userId)) return true;

  /**
   * SERVER OWNER
   */
  if (guild.ownerId === userId) return true;

  /**
   * ADMIN PERMISSIONS
   */
  if (member?.permissions?.has(PermissionFlagsBits.Administrator)) return true;

  /**
   * EXTRA OWNER
   */
  const existing = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guild.id), eq(extraOwners.userId, userId)))
    .limit(1);

  return existing.length > 0;
}
