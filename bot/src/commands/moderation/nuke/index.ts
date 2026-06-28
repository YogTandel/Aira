import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildNukeHelpUI } from '@/commands/moderation/nuke/ui/HelpUI';
import { buildNukeErrorUI } from '@/commands/moderation/nuke/ui/ErrorUI';
import { buildNukeCancelUI } from '@/commands/moderation/nuke/ui/CancelUI';
import { buildNukeSuccessUI } from '@/commands/moderation/nuke/ui/SuccessUI';
import { buildNukeNoPermissionUI } from '@/commands/moderation/nuke/ui/NoPermissionUI';
import { buildNukeConfirmUI } from '@/commands/moderation/nuke/ui/ConfirmUI';

/* ── HELPERS ────────────────────────────────────────────────────────────── */

/**
 * Check if the user has Manage Channels permission (or is admin/owner).
 */
function canManageChannels(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageChannels);
  return isOwner || isAdmin || canManage;
}

/* ── COMMAND DATA ───────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('nuke')
  .setDescription('Delete and recreate a channel, clearing all messages')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('Channel to nuke (defaults to current channel)')
      .addChannelTypes(
        ChannelType.GuildText,
        ChannelType.GuildVoice,
        ChannelType.GuildAnnouncement,
        ChannelType.PublicThread,
        ChannelType.PrivateThread,
        ChannelType.GuildStageVoice,
        ChannelType.GuildForum,
        ChannelType.GuildMedia,
      ),
  )
  .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information'));

/* ── SLASH EXECUTE ──────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const targetChannel = interaction.options.getChannel('channel') || interaction.channel;
  const showHelp = interaction.options.getBoolean('help');

  /**
   * PERMISSION CHECK
   */
  if (!canManageChannels(guild, member)) {
    return interaction.reply({
      components: [buildNukeNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildNukeHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * CHECK CANNOT NUKE CERTAIN CHANNELS
   */
  if (targetChannel.type === ChannelType.GuildCategory) {
    return interaction.reply({
      components: [
        buildNukeErrorUI(
          interaction.client,
          guild,
          'Cannot Nuke Category',
          'You cannot nuke a category channel.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * BOT PERMISSION CHECK
   */
  const botMember = await guild.members.fetchMe();

  if (!canManageChannels(guild, botMember)) {
    return interaction.reply({
      components: [
        buildNukeErrorUI(
          interaction.client,
          guild,
          'Bot Missing Permission',
          'I need the `Manage Channels` permission to nuke channels.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SEND CONFIRMATION UI
   */
  await interaction.reply({
    components: [buildNukeConfirmUI(interaction.client, guild, targetChannel, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();
  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 120_000 });

  collector.on('collect', async (i: any) => {
    /**
     * ONLY COMMAND USER
     */
    if (i.user.id !== interaction.user.id) {
      return i.reply({
        components: [
          buildNukeErrorUI(
            interaction.client,
            guild,
            'Not Authorized',
            'Only the command executor can use this interaction.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    /**
     * CONFIRM
     */
    if (i.customId === 'nuke_confirm') {
      finished = true;
      collector.stop('confirmed');

      await i.deferUpdate();

      try {
        const channelName = targetChannel.name;

        // Clone the channel first
        const newChannel = await targetChannel.clone({
          name: channelName,
          reason: `Channel nuked by ${interaction.user.tag}`,
        });

        // Delete the original channel
        await targetChannel.delete(`Nuked by ${interaction.user.tag}`);

        // Send success message in the new channel
        await newChannel.send({
          components: [buildNukeSuccessUI(interaction.client, guild, newChannel)],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch (err) {
        logger.error(`[Nuke] Failed to nuke channel: ${(err as Error).message}`);
        // If cloning/deletion failed, try to update the reply
        try {
          await i.editReply({
            components: [
              buildNukeErrorUI(
                interaction.client,
                guild,
                'Nuke Failed',
                `Failed to nuke the channel: ${(err as Error).message}`,
              ),
            ],
            flags: MessageFlags.IsComponentsV2,
          });
        } catch {
          // Channel might already be gone
        }
      }

      return;
    }

    /**
     * CANCEL
     */
    if (i.customId === 'nuke_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildNukeCancelUI(i.client, guild)],
      });
    }
  });

  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      try {
        await msg.edit({
          components: [buildNukeCancelUI(interaction.client, guild)],
        });
      } catch {
        // Channel might have been deleted
      }
    }
  });
}

/* ── PREFIX EXECUTE ─────────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const member = await guild.members.fetch(message.author.id);

  /**
   * HELP
   */
  if (args[0] === 'help') {
    return message.reply({
      components: [buildNukeHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!canManageChannels(guild, member)) {
    return message.reply({
      components: [buildNukeNoPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * RESOLVE TARGET CHANNEL
   * If a channel is mentioned, use that. Otherwise use the current channel.
   */
  const targetChannel =
    message.mentions.channels.first() ||
    guild.channels.cache.get(args[0] || '') ||
    message.channel;

  /**
   * CHECK CANNOT NUKE CERTAIN CHANNELS
   */
  if (targetChannel.type === ChannelType.GuildCategory) {
    return message.reply({
      components: [
        buildNukeErrorUI(
          message.client,
          guild,
          'Cannot Nuke Category',
          'You cannot nuke a category channel.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * BOT PERMISSION CHECK
   */
  const botMember = await guild.members.fetchMe();

  if (!canManageChannels(guild, botMember)) {
    return message.reply({
      components: [
        buildNukeErrorUI(
          message.client,
          guild,
          'Bot Missing Permission',
          'I need the `Manage Channels` permission to nuke channels.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SEND CONFIRMATION UI
   */
  const msg = await message.reply({
    components: [buildNukeConfirmUI(message.client, guild, targetChannel, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });

  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 120_000 });

  collector.on('collect', async (i: any) => {
    /**
     * ONLY COMMAND USER
     */
    if (i.user.id !== message.author.id) {
      return i.reply({
        components: [
          buildNukeErrorUI(
            message.client,
            guild,
            'Not Authorized',
            'Only the command executor can use this interaction.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    /**
     * CONFIRM
     */
    if (i.customId === 'nuke_confirm') {
      finished = true;
      collector.stop('confirmed');

      await i.deferUpdate();

      try {
        const channelName = targetChannel.name;

        // Clone the channel first
        const newChannel = await targetChannel.clone({
          name: channelName,
          reason: `Channel nuked by ${message.author.tag}`,
        });

        // Delete the original channel
        await targetChannel.delete(`Nuked by ${message.author.tag}`);

        // Send success message in the new channel
        await newChannel.send({
          components: [buildNukeSuccessUI(message.client, guild, newChannel)],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch (err) {
        logger.error(`[Nuke Prefix] Failed to nuke channel: ${(err as Error).message}`);
        try {
          await i.editReply({
            components: [
              buildNukeErrorUI(
                message.client,
                guild,
                'Nuke Failed',
                `Failed to nuke the channel: ${(err as Error).message}`,
              ),
            ],
            flags: MessageFlags.IsComponentsV2,
          });
        } catch {
          // Channel might already be gone
        }
      }

      return;
    }

    /**
     * CANCEL
     */
    if (i.customId === 'nuke_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildNukeCancelUI(i.client, guild)],
      });
    }
  });

  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      try {
        await msg.edit({
          components: [buildNukeCancelUI(message.client, guild)],
        });
      } catch {
        // Channel might have been deleted
      }
    }
  });
}
