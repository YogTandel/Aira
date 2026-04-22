import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { logger } from '@/utils/logger';
import { whitelist, extraOwners, antinuke } from '@/db/schema';
import { buildPunishmentDM } from '@/commands/security/antinuke/ui/PunishmentDMUI';
import { buildPunishmentFailUI } from '@/commands/security/antinuke/ui/PunishmentFailUI';

/**
 * CHECK TRUST (WHITELIST + EXTRA OWNER)
 */
async function isTrusted(guildId: string, userId: string) {
  const wl = await db
    .select()
    .from(whitelist)
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.userId, userId)))
    .limit(1);

  if (wl[0]?.all) return true;

  const owner = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, userId)))
    .limit(1);

  return owner.length > 0;
}

/**
 * GET CONFIGURED LOG CHANNEL ONLY
 */
async function getLogChannel(guild: any) {
  const config = await db.select().from(antinuke).where(eq(antinuke.guildId, guild.id)).limit(1);

  const logId = config[0]?.logChannelId;

  if (logId) {
    const channel = guild.channels.cache.get(logId);
    if (channel && channel.isTextBased()) return channel;
  }

  return guild.systemChannel;
}

/**
 * NOTIFY FAILURE (OWNER + LOG CHANNEL)
 */
async function notifyFailure(guild: any, data: any) {
  const ui = buildPunishmentFailUI(data);

  /**
   * DM OWNER
   */
  try {
    const owner = await guild.fetchOwner();
    await owner.send({
      components: [ui],
      flags: 32768,
    });
  } catch {
    // ignore DM failure
  }

  /**
   * LOG CHANNEL
   */
  try {
    const channel = await getLogChannel(guild);
    if (channel) {
      await channel.send({
        components: [ui],
      });
    }
  } catch {
    // ignore
  }
}

/**
 * APPLY PUNISHMENT
 */
export async function applyPunishment(guild: any, userId: string, type: string) {
  try {
    const member = await guild.members.fetch(userId).catch(() => null);
    if (!member) return;

    const botMember = guild.members.me;
    if (!botMember) return;

    /**
     * HARD SAFETY
     */
    if (userId === guild.ownerId) return;
    if (userId === botMember.id) return;

    /**
     * TRUST CHECK
     */
    if (await isTrusted(guild.id, userId)) return;

    /**
     * ROLE HIERARCHY CHECK
     */
    if (member.roles.highest.position >= botMember.roles.highest.position) {
      await notifyFailure(guild, {
        user: member.user,
        type,
        reason: 'Role hierarchy prevents action',
        error: 'Target user role is higher or equal to bot role',
      });
      return;
    }

    /**
     * EXECUTION
     */
    let success = false;

    /**
     * BAN
     */
    if (type === 'ban') {
      if (!botMember.permissions.has('BanMembers')) {
        await notifyFailure(guild, {
          user: member.user,
          type,
          reason: 'Missing BanMembers permission',
          error: 'Bot lacks BanMembers permission',
        });
        return;
      }

      try {
        await guild.members.ban(userId, { reason: 'Antinuke Protection' });
        success = true;
      } catch (err: any) {
        logger.error('Ban failed:', err.message);
        await notifyFailure(guild, {
          user: member.user,
          type,
          reason: 'Ban failed',
          error: err.message,
        });
      }
    }

    /**
     * KICK
     */
    if (type === 'kick') {
      if (!member.kickable) {
        await notifyFailure(guild, {
          user: member.user,
          type,
          reason: 'Hierarchy issue',
          error: 'Bot role is lower than target',
        });
        return;
      }

      try {
        await member.kick('Antinuke Protection');
        success = true;
      } catch (err: any) {
        logger.error('Kick failed:', err.message);
        await notifyFailure(guild, {
          user: member.user,
          type,
          reason: 'Kick failed',
          error: err.message,
        });
      }
    }

    /**
     * TIMEOUT + ROLE STRIP
     */
    if (type === 'timeout') {
      if (!botMember.permissions.has('ManageRoles')) {
        await notifyFailure(guild, {
          user: member.user,
          type,
          reason: 'Missing ManageRoles permission',
          error: 'Cannot timeout or remove roles',
        });
        return;
      }

      try {
        const rolesToRemove = member.roles.cache.filter(
          (role: any) => role.id !== guild.id && role.editable,
        );

        if (rolesToRemove.size > 0) {
          await member.roles.remove(rolesToRemove);
        }

        const MAX_TIMEOUT = 28 * 24 * 60 * 60 * 1000;
        await member.timeout(MAX_TIMEOUT, 'Antinuke Protection');

        success = true;
      } catch (err: any) {
        logger.error('Timeout failed:', err.message);
        await notifyFailure(guild, {
          user: member.user,
          type,
          reason: 'Timeout failed',
          error: err.message,
        });
      }
    }

    /**
     * DM USER (ONLY IF SUCCESS)
     */
    if (success) {
      try {
        const dmUI = buildPunishmentDM(member.user, type);

        await member.send({
          components: [dmUI],
          flags: 32768,
        });
      } catch {
        // ignore DM fail
      }
    }
  } catch (err) {
    logger.error('Punishment fatal error:', err);
  }
}
