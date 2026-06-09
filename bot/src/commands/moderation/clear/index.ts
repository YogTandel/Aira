import { logger } from '@/utils/logger';
import { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';

import { buildClearHelpUI } from '@/commands/moderation/clear/ui/HelpUI';
import { buildNoPermissionUI } from '@/commands/moderation/clear/ui/NoPermissionUI';
import { buildClearSuccessUI } from '@/commands/moderation/clear/ui/SuccessUI';
import { buildChannelSuccessUI } from '@/commands/moderation/clear/ui/ChannelUI';
import { buildUserClearSuccessUI } from '@/commands/moderation/clear/ui/UserUI';
import { buildClearErrorUI } from '@/commands/moderation/clear/ui/ErrorUI';

const MAX_BULK = 100;
const MAX_TOTAL = 1000;
const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;

/* ── HELPERS ─────────────────────────────────────────────────────────────── */

/**
 * Check if the user has Manage Messages permission (or is admin/owner).
 */
function canManageMessages(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageMessages);
  return isOwner || isAdmin || canManage;
}

/**
 * Bulk-delete messages in batches of 100, respecting the 14-day limit.
 * Returns the total number of deleted messages.
 */
async function bulkDeleteWithFallback(
  channel: any,
  amount: number,
  filter?: (msg: any) => boolean,
): Promise<number> {
  let deleted = 0;
  const cutoff = Date.now() - FOURTEEN_DAYS;

  while (deleted < amount) {
    const fetchSize = Math.min(MAX_BULK, amount - deleted);

    const messages = await channel.messages.fetch({ limit: fetchSize }).catch(() => null);

    if (!messages || messages.size === 0) break;

    // Filter out messages older than 14 days and apply optional filter
    const deletable = messages.filter((msg: any) => {
      if (msg.createdTimestamp < cutoff) return false;
      if (filter && !filter(msg)) return false;
      // Cannot delete messages older than 14 days via bulkDelete
      return true;
    });

    if (deletable.size === 0) {
      // If all fetched messages are too old, we're done
      break;
    }

    // Discord bulkDelete accepts max 100 messages at once
    const batch = deletable.first(Math.min(deletable.size, MAX_BULK));

    try {
      await channel.bulkDelete(batch, true);
    } catch {
      // Fallback: delete one by one
      for (const msg of batch) {
        try {
          await msg.delete();
          await new Promise((r) => setTimeout(r, 250)); // rate-limit safety
        } catch {
          // skip messages we can't delete
        }
      }
    }

    deleted += batch.length;

    // If we got fewer messages than requested, we've exhausted the channel
    if (messages.size < fetchSize) break;
  }

  return deleted;
}

/* ── COMMAND DATA ────────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('clear')
  .setDescription('Clear current chat messages or a specific chat')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
  .addChannelOption((opt) => opt.setName('chat').setDescription('Clear specific channel'))
  .addUserOption((opt) => opt.setName('user').setDescription('Delete user messages'))
  .addIntegerOption((opt) =>
    opt
      .setName('messages')
      .setDescription('messages count you want to delete')
      .setMinValue(1)
      .setMaxValue(MAX_TOTAL),
  )
  .addBooleanOption((opt) => opt.setName('help').setDescription('Show clear command help'));

/* ── SLASH EXECUTE ───────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const targetChat = interaction.options.getChannel('chat');
  const targetUser = interaction.options.getUser('user');
  const messageCount = interaction.options.getInteger('messages');
  const showHelp = interaction.options.getBoolean('help');

  /**
   * PERMISSION CHECK (Manage Messages or Admin)
   */
  if (!canManageMessages(guild, member)) {
    return interaction.reply({
      components: [buildNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildClearHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  await interaction.deferReply({
    flags: MessageFlags.Ephemeral,
  });

  const channel = interaction.channel;

  try {
    /**
     * CHAT — clear specific channel
     */
    if (targetChat) {
      if (!targetChat.isTextBased()) {
        return interaction.editReply({
          components: [
            buildClearErrorUI(
              interaction.client,
              guild,
              'Invalid Channel',
              'That channel is not a text channel.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      const deletedCount = await bulkDeleteWithFallback(targetChat, MAX_TOTAL);

      return interaction.editReply({
        components: [buildChannelSuccessUI(interaction.client, guild, targetChat, deletedCount)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * USER — delete messages from a specific user
     */
    if (targetUser) {
      if (!channel.isTextBased()) {
        return interaction.editReply({
          components: [
            buildClearErrorUI(
              interaction.client,
              guild,
              'Invalid Channel',
              'This channel is not a text channel.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      const deletedCount = await bulkDeleteWithFallback(
        channel,
        100,
        (msg) => msg.author.id === targetUser.id,
      );

      return interaction.editReply({
        components: [buildUserClearSuccessUI(interaction.client, guild, targetUser, deletedCount)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * MESSAGES — delete a specific number of messages
     */
    if (messageCount !== null) {
      if (!channel.isTextBased()) {
        return interaction.editReply({
          components: [
            buildClearErrorUI(
              interaction.client,
              guild,
              'Invalid Channel',
              'This channel is not a text channel.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      const deletedCount = await bulkDeleteWithFallback(channel, messageCount);

      return interaction.editReply({
        components: [buildClearSuccessUI(interaction.client, guild, deletedCount)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * DEFAULT — clear current channel
     */
    if (!channel.isTextBased()) {
      return interaction.editReply({
        components: [
          buildClearErrorUI(
            interaction.client,
            guild,
            'Invalid Channel',
            'This channel is not a text channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const deletedCount = await bulkDeleteWithFallback(channel, MAX_TOTAL);

    return interaction.editReply({
      components: [buildChannelSuccessUI(interaction.client, guild, channel, deletedCount)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error(`[Clear Command] ${(err as Error).message}`);
    return interaction.editReply({
      components: [
        buildClearErrorUI(
          interaction.client,
          guild,
          'Clear Failed',
          'Failed to clear messages. Make sure the messages are not older than 14 days.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

/* ── PREFIX EXECUTE ──────────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const member = await guild.members.fetch(message.author.id);

  /**
   * PERMISSION CHECK
   */
  if (!canManageMessages(guild, member)) {
    return message.reply({
      components: [buildNoPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const sub = args[0]?.toLowerCase();

  /**
   * HELP
   */
  if (!sub || sub === 'help') {
    return message.reply({
      components: [buildClearHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const channel = message.channel;

  if (!channel.isTextBased()) {
    return message.reply({
      components: [
        buildClearErrorUI(
          message.client,
          guild,
          'Invalid Channel',
          'This channel is not a text channel.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  try {
    /**
     * CHAT
     */
    if (sub === 'chat') {
      const targetChannel = message.mentions.channels.first() || channel;

      if (!targetChannel.isTextBased()) {
        return message.reply({
          components: [
            buildClearErrorUI(
              message.client,
              guild,
              'Invalid Channel',
              'That channel is not a text channel.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      const deletedCount = await bulkDeleteWithFallback(targetChannel, MAX_TOTAL);

      return channel.send({
        components: [buildChannelSuccessUI(message.client, guild, targetChannel, deletedCount)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * USER
     */
    if (sub === 'user') {
      const targetUser = message.mentions.users.first();
      const amount = parseInt(args[2], 10) || 100;

      if (!targetUser) {
        return message.reply({
          components: [
            buildClearErrorUI(
              message.client,
              guild,
              'Missing User',
              'Please mention a user. Usage: `clear user @user [amount]`',
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      const deletedCount = await bulkDeleteWithFallback(
        channel,
        Math.min(amount, MAX_TOTAL),
        (msg) => msg.author.id === targetUser.id,
      );

      return channel.send({
        components: [buildUserClearSuccessUI(message.client, guild, targetUser, deletedCount)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * MESSAGES
     */
    if (sub === 'messages') {
      const amount = parseInt(args[1], 10);

      if (!amount || amount < 1) {
        return message.reply({
          components: [
            buildClearErrorUI(
              message.client,
              guild,
              'Invalid Amount',
              'Please provide a valid amount. Usage: `clear messages <amount>`',
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      const deletedCount = await bulkDeleteWithFallback(channel, Math.min(amount, MAX_TOTAL));

      return channel.send({
        components: [buildClearSuccessUI(message.client, guild, deletedCount)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }
  } catch (err) {
    logger.error(`[Clear Prefix] ${(err as Error).message}`);
    return channel.send({
      components: [
        buildClearErrorUI(message.client, guild, 'Clear Failed', 'Failed to clear messages.'),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * UNKNOWN SUBCOMMAND → show help
   */
  return message.reply({
    components: [buildClearHelpUI(message.client, guild)],
    flags: MessageFlags.IsComponentsV2,
  });
}
