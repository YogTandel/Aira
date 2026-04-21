import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { logger } from '@/utils/logger';
import { whitelist, extraOwners } from '@/db/schema';
import { buildPunishmentDM } from '@/commands/security/antinuke/ui/PunishmentDMUI';
import { buildHierarchyWarning } from '@/commands/security/antinuke/ui/HierarchyWarningUI';

/**
 *  CHECK TRUST (WHITELIST + EXTRA OWNER)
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
 *  APPLY PUNISHMENT
 */
export async function applyPunishment(guild: any, userId: string, type: string) {
  try {
    const member = await guild.members.fetch(userId).catch(() => null);
    if (!member) return;

    const botMember = guild.members.me;

    /**
     * HARD SAFETY
     */
    if (userId === guild.ownerId) return;
    if (userId === botMember.id) return;

    if (await isTrusted(guild.id, userId)) return;

    /**
     * ROLE HIERARCHY CHECK
     */
    if (member.roles.highest.position >= botMember.roles.highest.position) {
      const embed = buildHierarchyWarning(member.user, member, type);

      const channel = guild.systemChannel || guild.channels.cache.find((c: any) => c.isTextBased());

      if (channel) {
        await channel.send({ embeds: [embed] }).catch(() => {});
      }

      return;
    }

    /**
     * 🔔 SEND DM (SAFE)
     */
    try {
      const dmUI = buildPunishmentDM(member.user, type);

      await member.send({
        components: [dmUI],
        flags: 32768, // Components V2 flag
      });
    } catch {
      // user DMs closed → ignore
    }

    /**
     * BAN
     */
    if (type === 'ban') {
      if (!botMember.permissions.has('BanMembers')) return;

      return guild.members.ban(userId, {
        reason: 'Antinuke Protection',
      });
    }

    /**
     * KICK
     */
    if (type === 'kick') {
      if (!member.kickable) return;

      return member.kick('Antinuke Protection');
    }

    /**
     * TIMEOUT + ROLE STRIP
     */
    if (type === 'timeout') {
      if (!botMember.permissions.has('ManageRoles')) return;

      const rolesToRemove = member.roles.cache.filter(
        (role: any) => role.id !== guild.id && role.editable,
      );

      if (rolesToRemove.size > 0) {
        await member.roles.remove(rolesToRemove, 'Antinuke Role Strip');
      }

      const MAX_TIMEOUT = 28 * 24 * 60 * 60 * 1000;

      await member.timeout(MAX_TIMEOUT, 'Antinuke Protection');
    }
  } catch (err) {
    logger.error('Punishment failed:', err);
  }
}
