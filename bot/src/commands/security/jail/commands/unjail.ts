import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';

import { logger } from '@/utils/logger';

import { buildNotJailedUI } from '@/commands/security/jail/ui/remove/NotJailedUI';
import { buildJailRemoveSuccessUI } from '@/commands/security/jail/ui/remove/SuccessUI';
import { buildUnjailInvalidUsageUI } from '@/commands/security/jail/ui/remove/InvalidUsageUI';
import { buildJailChannelReleaseUI } from '@/commands/security/jail/ui/remove/JailChannelReleaseUI';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { jailedUsers, jailLogs } from '@/db/schema';

/**
 * GET SETUP
 */
function getJailSetup(guild: any) {
  const role = guild.roles.cache.find((r: any) => r.name === 'Quarantine');
  const channel = guild.channels.cache.find((c: any) => c.name === 'jail');

  if (!role || !channel) return null;

  return { role, channel };
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');

  if (!target) {
    return interaction.reply({
      components: [buildUnjailInvalidUsageUI(interaction.user)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guildId = interaction.guild.id;
  const member = await interaction.guild.members.fetch(target.id);

  const setup = getJailSetup(interaction.guild);
  if (!setup) {
    return interaction.reply({
      content: `${icons.cross} Jail system not setup.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * GET USER FROM DB
   */
  const [jailData] = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));

  /**
   * NOT JAILED
   */
  if (!jailData) {
    return interaction.reply({
      components: [buildNotJailedUI(interaction.client, `<@${target.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * REMOVE JAIL ROLE
   */
  try {
    await member.roles.remove(setup.role.id);
  } catch (err) {
    logger.error('Unjail error:', err);
  }

  /**
   * RESTORE PREVIOUS ROLES
   */
  try {
    if (jailData.previousRoles?.length) {
      await member.roles.add(jailData.previousRoles);
    }
  } catch (err) {
    logger.error('Failed to restore roles:', err);
  }

  /**
   * DELETE FROM DB
   */
  try {
    await db
      .delete(jailedUsers)
      .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));
  } catch (err) {
    logger.error('DB delete failed:', err);
  }

  /**
   * LOG ACTION
   */
  try {
    await db.insert(jailLogs).values({
      guildId,
      userId: target.id,
      action: 'unjail',
      moderatorId: interaction.user.id,
      reason: 'Manual unjail',
    });
  } catch (err) {
    logger.error('Log insert failed:', err);
  }

  /**
   * SEND MESSAGE IN JAIL CHANNEL (FIXED V2)
   */
  try {
    const jailChannel = interaction.guild.channels.cache.get(setup.channel.id);

    if (jailChannel && jailChannel.isTextBased()) {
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

  /**
   * SUCCESS UI
   */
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

  if (!target) {
    return message.reply({
      components: [buildUnjailInvalidUsageUI(message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guildId = message.guild.id;
  const member = await message.guild.members.fetch(target.id);

  const setup = getJailSetup(message.guild);
  if (!setup) {
    return message.reply(`${icons.cross} Jail system not setup.`);
  }

  /**
   * GET USER FROM DB
   */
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

  /**
   * REMOVE ROLE
   */
  try {
    await member.roles.remove(setup.role.id);
  } catch (err) {
    logger.error(err);
  }

  /**
   * RESTORE ROLES
   */
  try {
    if (jailData.previousRoles?.length) {
      await member.roles.add(jailData.previousRoles);
    }
  } catch (err) {
    logger.error('Failed to restore roles:', err);
  }

  /**
   * DELETE FROM DB
   */
  try {
    await db
      .delete(jailedUsers)
      .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));
  } catch (err) {
    logger.error('DB delete failed:', err);
  }

  /**
   * LOG ACTION
   */
  try {
    await db.insert(jailLogs).values({
      guildId,
      userId: target.id,
      action: 'unjail',
      moderatorId: message.author.id,
      reason: 'Manual unjail',
    });
  } catch (err) {
    logger.error('Log insert failed:', err);
  }

  /**
   * SEND IN JAIL CHANNEL (FIXED)
   */
  try {
    const jailChannel = message.guild.channels.cache.get(setup.channel.id);

    if (jailChannel && jailChannel.isTextBased()) {
      await jailChannel.send({
        components: [
          buildJailChannelReleaseUI(message.client, `<@${target.id}>`, `<@${message.author.id}>`),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  } catch (err) {
    logger.error('Failed to send jail release UI:', err);
  }

  /**
   * SUCCESS UI
   */
  return message.reply({
    components: [
      buildJailRemoveSuccessUI(message.client, `<@${target.id}>`, `<@${message.author.id}>`),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
