import { MessageFlags } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { sendJailLog } from '@/commands/security/jail/utils/sendJailLog';

import { getJailSetup } from '@/commands/security/jail/utils/getJailSetup';
import { canBotManageRole } from '@/commands/security/jail/utils/performJail';
import { buildNotJailedUI } from '@/commands/security/jail/ui/remove/NotJailedUI';
import { buildJailNotSetupUI } from '@/commands/security/jail/ui/remove/NotSetupUI';
import { buildJailRemoveSuccessUI } from '@/commands/security/jail/ui/remove/SuccessUI';
import { buildUnjailInvalidUsageUI } from '@/commands/security/jail/ui/remove/InvalidUsageUI';
import { buildJailChannelReleaseUI } from '@/commands/security/jail/ui/remove/JailChannelReleaseUI';
import { getGuildPrefix } from '@/utils/getGuildPrefix';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { jailedUsers, jailLogs } from '@/db/schema';

/**
 * SAFE ROLE RESTORE
 */
async function restoreRoles(member: any, guild: any, setup: any, previousRoles: string[]) {
  try {
    const me = guild.members.me ?? (await guild.members.fetchMe());

    const validRoles = previousRoles.filter((roleId: string) => {
      const role = guild.roles.cache.get(roleId);
      if (!role) return false;
      if (role.id === setup.role.id) return false;
      if (member.roles.cache.has(role.id)) return false;
      return canBotManageRole(role, me);
    });

    if (validRoles.length > 0) {
      await member.roles.add(validRoles);
    }
  } catch (err) {
    logger.error('Role restore failed:', err);
  }
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const prefix = await getGuildPrefix(interaction.guildId);

  if (!target) {
    return interaction.reply({
      components: [buildUnjailInvalidUsageUI(interaction.user, prefix)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guild = interaction.guild;
  const guildId = guild.id;

  const member = await guild.members.fetch(target.id).catch(() => null);

  if (!member) {
    return interaction.reply(
      buildErrorReply('Member Not Found', 'That user is not in this server.'),
    );
  }

  const setup = await getJailSetup(guild);

  if (!setup) {
    return interaction.reply({
      components: [buildJailNotSetupUI(interaction.client)],
      flags: MessageFlags.Ephemeral,
    });
  }

  const [jailData] = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));

  if (!jailData) {
    return interaction.reply({
      components: [buildNotJailedUI(interaction.client, `<@${target.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * REMOVE QUARANTINE
   */
  try {
    if (member.roles.cache.has(setup.role.id)) {
      await member.roles.remove(setup.role.id);
    }
  } catch (err) {
    logger.error('Failed removing quarantine:', err);
  }

  /**
   * RESTORE ROLES
   */
  if (jailData.previousRoles?.length) {
    await restoreRoles(member, guild, setup, jailData.previousRoles);
  }

  /**
   * DELETE DB
   */
  await db
    .delete(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));

  /**
   * LOG DB
   */
  await db.insert(jailLogs).values({
    guildId,
    userId: target.id,
    action: 'unjail',
    moderatorId: interaction.user.id,
    reason: 'Manual unjail',
  });

  /**
   * SEND LOG CHANNEL
   */
  await sendJailLog(
    interaction.client,
    guild,
    'unjail',
    `<@${target.id}>`,
    `<@${interaction.user.id}>`,
  );

  /**
   * SEND IN JAIL CHANNEL
   */
  try {
    const jailChannel = guild.channels.cache.get(setup.channel.id);

    if (jailChannel?.isTextBased()) {
      await jailChannel.send({
        components: [
          buildJailChannelReleaseUI(
            interaction.client,
            `<@${target.id}>`,
            `<@${interaction.user.id}>`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  } catch (err) {
    logger.error('Failed to send jail release UI:', err);
  }

  return interaction.reply({
    components: [
      buildJailRemoveSuccessUI(interaction.client, `<@${target.id}>`, `<@${interaction.user.id}>`),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const target = message.mentions.users.first();
  const prefix = await getGuildPrefix(message.guildId);

  if (!target) {
    return message.reply({
      components: [buildUnjailInvalidUsageUI(message.author, prefix)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guild = message.guild;
  const guildId = guild.id;

  const member = await guild.members.fetch(target.id).catch(() => null);

  if (!member) {
    return message.reply(
      buildErrorReply('Member Not Found', 'That user is not in this server.'),
    );
  }

  const setup = await getJailSetup(guild);

  if (!setup) {
    return message.reply({
      components: [buildJailNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const [jailData] = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));

  if (!jailData) {
    return message.reply({
      components: [buildNotJailedUI(message.client, `<@${target.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  try {
    if (member.roles.cache.has(setup.role.id)) {
      await member.roles.remove(setup.role.id);
    }
  } catch (err) {
    logger.error(String(err));
  }

  if (jailData.previousRoles?.length) {
    await restoreRoles(member, guild, setup, jailData.previousRoles);
  }

  await db
    .delete(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));

  await db.insert(jailLogs).values({
    guildId,
    userId: target.id,
    action: 'unjail',
    moderatorId: message.author.id,
    reason: 'Manual unjail',
  });

  await sendJailLog(message.client, guild, 'unjail', `<@${target.id}>`, `<@${message.author.id}>`);

  try {
    const jailChannel = guild.channels.cache.get(setup.channel.id);

    if (jailChannel?.isTextBased()) {
      await jailChannel.send({
        components: [
          buildJailChannelReleaseUI(message.client, `<@${target.id}>`, `<@${message.author.id}>`),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  } catch (err) {
    logger.error(String(err));
  }

  return message.reply({
    components: [
      buildJailRemoveSuccessUI(message.client, `<@${target.id}>`, `<@${message.author.id}>`),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
