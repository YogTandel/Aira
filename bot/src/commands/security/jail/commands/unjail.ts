import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildNotJailedUI } from '@/commands/security/jail/ui/remove/NotJailedUI';
import { buildJailRemoveSuccessUI } from '@/commands/security/jail/ui/remove/SuccessUI';
import { buildUnjailInvalidUsageUI } from '@/commands/security/jail/ui/remove/InvalidUsageUI';
import { buildJailChannelReleaseUI } from '@/commands/security/jail/ui/remove/JailChannelReleaseUI';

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
  const member = await interaction.guild.members.fetch(target.id);

  const setup = getJailSetup(interaction.guild);
  if (!setup) {
    return interaction.reply({
      content: `${icons.cross} Jail system not setup.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * CHECK IF USER IS JAILED
   */
  if (!member.roles.cache.has(setup.role.id)) {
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
   * SEND MESSAGE IN JAIL CHANNEL
   */
  try {
    const jailChannel = interaction.guild.channels.cache.get(setup.channel.id);

    if (jailChannel) {
      await jailChannel.send({
        content: `<@${target.id}>`,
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
  } catch {}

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

  const member = await message.guild.members.fetch(target.id);

  const setup = getJailSetup(message.guild);
  if (!setup) {
    return message.reply(`${icons.cross} Jail system not setup.`);
  }

  if (!member.roles.cache.has(setup.role.id)) {
    return message.reply({
      components: [buildNotJailedUI(message.client, `<@${target.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  try {
    await member.roles.remove(setup.role.id);
  } catch (err) {
    logger.error(err);
  }

  /**
   * JAIL CHANNEL MESSAGE
   */
  try {
    const jailChannel = message.guild.channels.cache.get(setup.channel.id);

    if (jailChannel) {
      await jailChannel.send({
        content: `<@${target.id}>`,
        components: [
          buildJailChannelReleaseUI(message.client, `<@${target.id}>`, `<@${message.author.id}>`),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  } catch {}

  return message.reply({
    components: [
      buildJailRemoveSuccessUI(message.client, `<@${target.id}>`, `<@${message.author.id}>`),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
