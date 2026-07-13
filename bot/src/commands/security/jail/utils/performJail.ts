import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { jailedUsers, jailLogs } from '@/db/schema';

import { sendJailLog } from '@/commands/security/jail/utils/sendJailLog';
import { buildJailChannelUI } from '@/commands/security/jail/ui/add/JailChannelUI';

export async function performJail(
  guild: any,
  member: any,
  moderator: any,
  reason: string,
  setup: any,
  client: any,
) {
  const guildId = guild.id;

  const previousRoles = member.roles.cache
    .filter((r: any) => r.id !== guild.id && r.id !== setup.role.id)
    .map((r: any) => r.id);

  const removableRoles = previousRoles.filter((roleId: string) => {
    const role = guild.roles.cache.get(roleId);
    return role && role.position < guild.members.me.roles.highest.position;
  });

  if (removableRoles.length > 0) {
    await member.roles.remove(removableRoles);
  }

  await member.roles.add(setup.role.id);

  await db.insert(jailedUsers).values({
    guildId,
    userId: member.id,
    jailedBy: moderator.id,
    reason,
    previousRoles,
  });

  await db.insert(jailLogs).values({
    guildId,
    userId: member.id,
    action: 'jail',
    moderatorId: moderator.id,
    reason,
  });

  await sendJailLog(client, guild, 'jail', `<@${member.id}>`, `<@${moderator.id}>`, reason);

  const jailChannel = guild.channels.cache.get(setup.channel.id);

  if (jailChannel?.isTextBased()) {
    try {
      await jailChannel.send({
        components: [buildJailChannelUI(client, `<@${member.id}>`, `<@${moderator.id}>`, reason)],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err) {
      logger.error('Failed to send jail UI:', err);
    }
  }
}
