import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { jailedUsers, jailLogs } from '@/db/schema';

import { sendJailLog } from '@/commands/security/jail/utils/sendJailLog';
import { buildJailChannelUI } from '@/commands/security/jail/ui/add/JailChannelUI';

export class JailActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JailActionError';
  }
}

/** Discord: Admin does not bypass hierarchy; managed roles can never be removed. */
export function canBotManageRole(role: any, botMember: any) {
  if (!role || !botMember) return false;
  if (role.id === role.guild?.id) return false;
  if (role.managed) return false;
  if (role.position >= botMember.roles.highest.position) return false;
  return true;
}

async function resolveBotMember(guild: any) {
  if (guild.members.me) return guild.members.me;
  return guild.members.fetchMe();
}

/**
 * Strip manageable roles and apply quarantine.
 * Keeps managed / higher roles so a single bad role cannot 50013 the whole jail.
 */
export async function performJail(
  guild: any,
  member: any,
  moderator: any,
  reason: string,
  setup: any,
  client: any,
) {
  const guildId = guild.id;
  const me = await resolveBotMember(guild);
  const jailRole = setup.role;

  if (member.id === guild.ownerId) {
    throw new JailActionError('Cannot jail the server owner.');
  }

  if (member.id === me.id) {
    throw new JailActionError('I cannot jail myself.');
  }

  if (
    member.roles.highest?.position >= me.roles.highest.position &&
    guild.ownerId !== me.id
  ) {
    throw new JailActionError(
      `My highest role must be above <@${member.id}>'s highest role (Admin alone is not enough).`,
    );
  }

  if (!canBotManageRole(jailRole, me)) {
    throw new JailActionError(
      'Move the **Quarantine** role below my highest role in Server Settings → Roles, then try again.',
    );
  }

  const previousRoles = member.roles.cache
    .filter((r: any) => r.id !== guild.id)
    .map((r: any) => r.id as string);

  const removableRoles = previousRoles.filter((roleId: string) => {
    if (roleId === jailRole.id) return false;
    return canBotManageRole(guild.roles.cache.get(roleId), me);
  });

  const keptRoles = previousRoles.filter((roleId: string) => {
    if (roleId === jailRole.id) return false;
    return !canBotManageRole(guild.roles.cache.get(roleId), me);
  });

  const nextRoleIds = [...new Set([...keptRoles, jailRole.id])];

  try {
    await member.roles.set(nextRoleIds, `Jailed by ${moderator.tag ?? moderator.id}: ${reason}`);
  } catch (err: any) {
    logger.warn(
      `[Jail] roles.set failed (${err?.code ?? err?.message}); falling back to per-role updates`,
    );

    for (const roleId of removableRoles) {
      try {
        await member.roles.remove(roleId, `Jailed by ${moderator.tag ?? moderator.id}`);
      } catch (removeErr: any) {
        logger.warn(`[Jail] could not remove role ${roleId}: ${removeErr?.message ?? removeErr}`);
      }
    }

    try {
      await member.roles.add(jailRole.id, `Jailed by ${moderator.tag ?? moderator.id}: ${reason}`);
    } catch (addErr: any) {
      const code = addErr?.code;
      if (code === 50013) {
        throw new JailActionError(
          'Missing permission to apply Quarantine — drag **Quarantine** under my highest role, and make sure I have **Manage Roles**.',
        );
      }
      throw addErr;
    }
  }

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
