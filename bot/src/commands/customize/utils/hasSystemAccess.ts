import { PermissionFlagsBits } from 'discord.js';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import { env } from '@/config/env';
import { logger } from '@/utils/logger';

/**
 * GLOBAL ACCESS CHECK
 * Permissions required:
 * 1. DEV_IDS from env
 * 2. Server owner
 * 3. Admin permission + role higher than bot
 * 4. Extra owner + role higher than bot
 */
export async function hasSystemAccess(guild: any, member: any, userId: string) {
  try {
    /**
     * DEV
     */
    if (env.DEVS_IDS.filter(Boolean).includes(userId)) return true;

    /**
     * SERVER OWNER
     */
    if (guild.ownerId === userId) return true;

    /**
     * Check role hierarchy (user role must be higher than bot role)
     */
    if (!member) {
      logger.warn(`[System Access] No member object for user ${userId}`);
      return false;
    }

    const botMember = await guild.members.fetchMe();
    const botHighestRole = botMember.roles.highest;
    const userHighestRole = member.roles.highest;

    // User role must be higher than bot role
    const hasHigherRole = userHighestRole.position > botHighestRole.position;

    /**
     * ADMIN PERMISSIONS (with role check)
     */
    if (member?.permissions?.has(PermissionFlagsBits.Administrator) && hasHigherRole) return true;

    /**
     * EXTRA OWNER (with role check)
     */
    const existing = await db
      .select()
      .from(extraOwners)
      .where(and(eq(extraOwners.guildId, guild.id), eq(extraOwners.userId, userId)))
      .limit(1);

    if (existing.length > 0 && hasHigherRole) return true;

    return false;
  } catch (error) {
    logger.error(`[System Access] Error checking access for user ${userId}:`, error);
    return false;
  }
}
