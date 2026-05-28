import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { buildCancelUI } from '@/commands/moderation/hide/ui/CancelUI';
import { buildHideSuccessUI } from '@/commands/moderation/hide/ui/MainUI';
import { buildUnhideSuccessUI } from '@/commands/moderation/hide/ui/UnhideSuccessUI';
import { buildInvalidChannelUI } from '@/commands/moderation/hide/ui/InvalidChannelUI';

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('hide')
  .setDescription('Hide the current text channel from everyone.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels);

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const channel = interaction.channel;

  if (!channel || channel.type !== ChannelType.GuildText) {
    return interaction.reply({
      components: [buildInvalidChannelUI(interaction.client, interaction.guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * CHECK CURRENT STATE
   */
  const overwrite = channel.permissionOverwrites.cache.get(interaction.guild.roles.everyone.id);

  const isHidden = overwrite?.deny.has('ViewChannel');

  /**
   * TOGGLE
   */
  await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
    ViewChannel: isHidden ? true : false,
  });

  return interaction.reply({
    components: [
      isHidden
        ? buildUnhideSuccessUI(interaction.client, interaction.guild, channel, interaction.user)
        : buildHideSuccessUI(interaction.client, interaction.guild, channel, interaction.user),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any) {
  const channel = message.channel;

  const overwrite = channel.permissionOverwrites.cache.get(message.guild.roles.everyone.id);

  const isHidden = overwrite?.deny.has('ViewChannel');

  await channel.permissionOverwrites.edit(message.guild.roles.everyone, {
    ViewChannel: isHidden ? true : false,
  });

  return message.reply({
    components: [
      isHidden
        ? buildUnhideSuccessUI(message.client, message.guild, channel, message.author)
        : buildHideSuccessUI(message.client, message.guild, channel, message.author),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * BUTTON HANDLER
 */
export async function handleButton(interaction: any) {
  const [action, channelId] = interaction.customId.split(':');

  /**
   * TOGGLE BUTTON
   */
  if (action === 'hide_toggle') {
    const channel = interaction.guild.channels.cache.get(channelId);
    if (!channel) return;

    const overwrite = channel.permissionOverwrites.cache.get(interaction.guild.roles.everyone.id);

    const isHidden = overwrite?.deny.has('ViewChannel');

    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
      ViewChannel: isHidden ? true : false,
    });

    return interaction.update({
      components: [
        isHidden
          ? buildUnhideSuccessUI(interaction.client, interaction.guild, channel, interaction.user)
          : buildHideSuccessUI(interaction.client, interaction.guild, channel, interaction.user),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DELETE BUTTON
   */
  if (interaction.customId === 'delete_message') {
    await interaction.update({
      components: [buildCancelUI(interaction.client, interaction.guild)],
    });

    setTimeout(() => {
      interaction.deleteReply().catch(() => {});
    }, 1500);
  }
}
