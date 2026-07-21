import type { GuildMember } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';

import { getAutoroleIds } from '@/autorole/db';
import { logger } from '@/utils/logger';

export async function handleAutoroleMemberAdd(member: GuildMember) {
  if (member.user.bot) return;

  try {
    const me = member.guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) return;

    const roleIds = await getAutoroleIds(member.guild.id);
    if (!roleIds.length) return;

    const assignable = roleIds.filter((id) => {
      const role = member.guild.roles.cache.get(id);
      return role && role.id !== member.guild.id && role.comparePositionTo(me.roles.highest) < 0;
    });

    if (!assignable.length) return;

    await member.roles.add(assignable, '[Autorole] New member join roles').catch(() => null);
  } catch (err) {
    logger.error('[Autorole] guildMemberAdd failed:', err);
  }
}
