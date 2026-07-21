import type { GuildMember } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';

import { logger } from '@/utils/logger';

/**
 * Assigns the highest configured level role the member has newly reached,
 * removing any other configured tier roles they hold (single current-tier
 * behaviour, ported from ihrz's `/ranks roles`).
 */
export async function applyLevelRoles(
  member: GuildMember,
  newLevel: number,
  levelRoles: Record<string, string>,
): Promise<void> {
  const entries = Object.entries(levelRoles)
    .map(([level, roleId]) => ({ level: Number(level), roleId }))
    .filter((e) => Number.isFinite(e.level));

  if (!entries.length) return;

  try {
    const me = member.guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) return;

    const eligible = entries.filter((e) => e.level <= newLevel);
    if (!eligible.length) return;

    const target = eligible.reduce((a, b) => (b.level > a.level ? b : a));

    const targetRole = member.guild.roles.cache.get(target.roleId);
    const assignable =
      targetRole && targetRole.id !== member.guild.id && targetRole.comparePositionTo(me.roles.highest) < 0;

    const toRemove = entries
      .filter((e) => e.roleId !== target.roleId && member.roles.cache.has(e.roleId))
      .map((e) => e.roleId);

    if (toRemove.length) {
      await member.roles.remove(toRemove, '[Rank] Level tier changed').catch(() => null);
    }

    if (assignable && !member.roles.cache.has(target.roleId)) {
      await member.roles.add(target.roleId, `[Rank] Reached level ${newLevel}`).catch(() => null);
    }
  } catch (err) {
    logger.error('[Rank] applyLevelRoles failed:', err);
  }
}
