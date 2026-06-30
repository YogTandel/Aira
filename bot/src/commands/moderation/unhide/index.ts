import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { buildSimpleReply } from '@/ui/SimpleUI';

import {
  checkChannelModerationAccess,
  replyChannelModerationAccessError,
} from '@/commands/moderation/utils/channelCommandAccess';
import { buildCancelUI } from '@/commands/moderation/unhide/ui/CancelUI';
import { buildUnhideSuccessUI } from '@/commands/moderation/unhide/ui/MainUI';
import { buildNotHiddenUI } from '@/commands/moderation/unhide/ui/NotHiddenUI';
import { buildHideSuccessUI } from '@/commands/moderation/unhide/ui/HideSuccessUI';
import { buildInvalidChannelUI } from '@/commands/moderation/unhide/ui/InvalidChannelUI';

const INACTIVITY_TIMEOUT = 60_000;
const inactivityTimers = new Map<string, ReturnType<typeof setTimeout>>();

function clearInactivityTimeout(messageId: string) {
  const timer = inactivityTimers.get(messageId);
  if (timer) clearTimeout(timer);
  inactivityTimers.delete(messageId);
}

function scheduleInactivityTimeout({
  messageId,
  edit,
  client,
  guild,
  channel,
  user,
  isHidden,
}: {
  messageId: string;
  edit: (payload: any) => Promise<any>;
  client: any;
  guild: any;
  channel: any;
  user: any;
  isHidden: boolean;
}) {
  clearInactivityTimeout(messageId);

  const timer = setTimeout(() => {
    edit({
      components: [
        isHidden
          ? buildHideSuccessUI(client, guild, channel, user, true)
          : buildUnhideSuccessUI(client, guild, channel, user, true),
      ],
      flags: MessageFlags.IsComponentsV2,
    }).catch(() => {});

    inactivityTimers.delete(messageId);
  }, INACTIVITY_TIMEOUT);

  inactivityTimers.set(messageId, timer);
}

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('unhide')
  .setDescription('Unhide the current text channel for everyone.')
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

  const access = await checkChannelModerationAccess({
    guild: interaction.guild,
    channel,
    client: interaction.client,
    userId: interaction.user.id,
  });

  if (await replyChannelModerationAccessError(interaction, access)) return;

  const overwrite = channel.permissionOverwrites.cache.get(interaction.guild.roles.everyone.id);

  const isHidden = overwrite?.deny.has('ViewChannel');

  if (!isHidden) {
    return interaction.reply({
      components: [buildNotHiddenUI(interaction.client, interaction.guild, channel)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
    ViewChannel: true,
  });

  await interaction.reply({
    components: [
      buildUnhideSuccessUI(interaction.client, interaction.guild, channel, interaction.user),
    ],
    flags: MessageFlags.IsComponentsV2,
  });

  const reply = await interaction.fetchReply();
  scheduleInactivityTimeout({
    messageId: reply.id,
    edit: (payload) => interaction.editReply(payload),
    client: interaction.client,
    guild: interaction.guild,
    channel,
    user: interaction.user,
    isHidden: false,
  });

  return reply;
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any) {
  const channel = message.channel;

  const access = await checkChannelModerationAccess({
    guild: message.guild,
    channel,
    client: message.client,
    userId: message.author.id,
  });

  if (await replyChannelModerationAccessError(message, access)) return;

  const overwrite = channel.permissionOverwrites.cache.get(message.guild.roles.everyone.id);

  const isHidden = overwrite?.deny.has('ViewChannel');

  if (!isHidden) {
    return message.reply({
      components: [buildNotHiddenUI(message.client, message.guild, channel)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await channel.permissionOverwrites.edit(message.guild.roles.everyone, {
    ViewChannel: true,
  });

  const reply = await message.reply({
    components: [buildUnhideSuccessUI(message.client, message.guild, channel, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });

  scheduleInactivityTimeout({
    messageId: reply.id,
    edit: (payload) => reply.edit(payload),
    client: message.client,
    guild: message.guild,
    channel,
    user: message.author,
    isHidden: false,
  });

  return reply;
}

/**
 * BUTTON HANDLER
 */
export async function handleButton(interaction: any) {
  const [action, channelId] = interaction.customId.split(':');

  if (!interaction.guild) {
    return interaction.reply(
      buildSimpleReply('This button can only be used in a server.', true),
    );
  }

  /**
   * TOGGLE BUTTON
   */
  if (action === 'unhide_toggle') {
    await interaction.deferUpdate();

    const channel =
      interaction.guild.channels.cache.get(channelId) ??
      (await interaction.guild.channels.fetch(channelId).catch(() => null));

    if (!channel || !('permissionOverwrites' in channel)) {
      return interaction.editReply({
        components: [buildInvalidChannelUI(interaction.client, interaction.guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const access = await checkChannelModerationAccess({
      guild: interaction.guild,
      channel,
      client: interaction.client,
      userId: interaction.user.id,
    });

    if (!access.allowed) {
      return interaction.followUp({
        components: access.components,
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    const overwrite = channel.permissionOverwrites.cache.get(interaction.guild.roles.everyone.id);

    const isHidden = overwrite?.deny.has('ViewChannel');

    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
      ViewChannel: isHidden ? true : false,
    });

    await interaction.editReply({
      components: [
        isHidden
          ? buildUnhideSuccessUI(interaction.client, interaction.guild, channel, interaction.user)
          : buildHideSuccessUI(interaction.client, interaction.guild, channel, interaction.user),
      ],
      flags: MessageFlags.IsComponentsV2,
    });

    scheduleInactivityTimeout({
      messageId: interaction.message.id,
      edit: (payload) => interaction.editReply(payload),
      client: interaction.client,
      guild: interaction.guild,
      channel,
      user: interaction.user,
      isHidden: !isHidden,
    });

    return;
  }

  /**
   * DELETE BUTTON
   */
  if (interaction.customId === 'unhide_delete_message') {
    clearInactivityTimeout(interaction.message.id);

    await interaction.deferUpdate();

    await interaction.editReply({
      components: [buildCancelUI(interaction.client, interaction.guild)],
      flags: MessageFlags.IsComponentsV2,
    });

    setTimeout(() => {
      interaction.deleteReply().catch(() => {});
    }, 1500);
  }
}
