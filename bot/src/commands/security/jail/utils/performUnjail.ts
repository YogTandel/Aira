import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { and, eq } from 'drizzle-orm';
import { jailedUsers, jailLogs } from '@/db/schema';

import { sendJailLog } from '@/commands/security/jail/utils/sendJailLog';
import { canBotManageRole, JailActionError } from '@/commands/security/jail/utils/performJail';
import { buildJailChannelReleaseUI } from '@/commands/security/jail/ui/remove/JailChannelReleaseUI';

async function resolveBotMember(guild: any) {
  if (guild.members.me) return guild.members.me;
  return guild.members.fetchMe();
}

/**
 * Remove Quarantine and restore previous roles in one roles.set when possible.
 */
export async function performUnjail(
  guild: any,
  member: any,
  moderator: any,
  setup: any,
  previousRoles: string[],
  client: any,
) {
  const me = await resolveBotMember(guild);
  const jailRole = setup.role;

  if (!canBotManageRole(jailRole, me)) {
    throw new JailActionError(
      'I cannot remove **Quarantine** because it is above my highest role. Drag Quarantine under my role, then unjail again.',
    );
  }

  // Refresh so role cache matches Discord
  member = await guild.members.fetch({ user: member.id, force: true });

  const restoreIds = (previousRoles ?? []).filter((roleId: string) => {
    if (roleId === guild.id || roleId === jailRole.id) return false;
    const role = guild.roles.cache.get(roleId);
    if (!role) return false;
    return canBotManageRole(role, me);
  });

  // Keep managed / higher roles the member still has (booster, etc.) — never Quarantine
  const keptCurrent = member.roles.cache
    .filter((r: any) => r.id !== guild.id && r.id !== jailRole.id && !canBotManageRole(r, me))
    .map((r: any) => r.id as string);

  const nextRoleIds = [...new Set([...keptCurrent, ...restoreIds])];

  try {
    await member.roles.set(nextRoleIds, `Unjailed by ${moderator.tag ?? moderator.id}`);
  } catch (err: any) {
    logger.warn(`[Unjail] roles.set failed (${err?.code ?? err?.message}); falling back`);

    try {
      if (member.roles.cache.has(jailRole.id)) {
        await member.roles.remove(jailRole.id, `Unjailed by ${moderator.tag ?? moderator.id}`);
      }
    } catch (removeErr: any) {
      if (removeErr?.code === 50013) {
        throw new JailActionError(
          'Missing permission to remove **Quarantine**. Move it under my highest role and try again.',
        );
      }
      throw removeErr;
    }

    if (restoreIds.length > 0) {
      try {
        await member.roles.add(restoreIds, `Unjailed by ${moderator.tag ?? moderator.id}`);
      } catch (addErr) {
        logger.error('[Unjail] role restore partial failure:', addErr);
      }
    }
  }

  // Final guarantee — Quarantine must be gone
  member = await guild.members.fetch({ user: member.id, force: true });
  if (member.roles.cache.has(jailRole.id)) {
    try {
      await member.roles.remove(jailRole.id, `Unjailed by ${moderator.tag ?? moderator.id}`);
    } catch (err: any) {
      logger.error('[Unjail] Quarantine still present after restore:', err);
      throw new JailActionError(
        'Quarantine could not be removed. Move **Quarantine** under my highest role, then run unjail again.',
      );
    }
  }

  await db
    .delete(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guild.id), eq(jailedUsers.userId, member.id)));

  await db.insert(jailLogs).values({
    guildId: guild.id,
    userId: member.id,
    action: 'unjail',
    moderatorId: moderator.id,
    reason: 'Manual unjail',
  });

  await sendJailLog(client, guild, 'unjail', `<@${member.id}>`, `<@${moderator.id}>`);

  const jailChannel = guild.channels.cache.get(setup.channel.id);
  if (jailChannel?.isTextBased()) {
    try {
      await jailChannel.send({
        components: [buildJailChannelReleaseUI(client, `<@${member.id}>`, `<@${moderator.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err) {
      logger.error('Failed to send jail release UI:', err);
    }
  }
}
