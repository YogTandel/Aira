import { logger } from '@/utils/logger';
import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { buildUnlockUI } from '@/commands/moderation/lock/ui/UnlockUI';
import { buildLockHelpUI } from '@/commands/moderation/lock/ui/HelpUI';
import { buildClearErrorUI } from '@/commands/moderation/lock/ui/ErrorUI';
import { buildLockSuccessUI } from '@/commands/moderation/lock/ui/SuccessUI';
import { buildTimeFormatUI } from '@/commands/moderation/lock/ui/TimeFormatUI';
import { buildNoPermissionUI } from '@/commands/moderation/lock/ui/NoPermissionUI';

/**
 * Check if the user has Manage Channels permission (or is admin/owner).
 */
function canManageChannels(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageChannels);
  return isOwner || isAdmin || canManage;
}

/**
 * Time Durations
 */
function parseDuration(input: string): number | null {
  const match = input.match(/^(\d+)(m|h|d|w|mo|y)$/);
  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    m: 60,
    h: 3600,
    d: 86400,
    w: 604800,
    mo: 2592000, // 30 days
    y: 31536000, // 365 days
  };

  return value * multipliers[unit];
}

/* ── COMMAND DATA ────────────────────────────────────────────────────────── */
export const data = new SlashCommandBuilder()
  .setName('lock')
  .setDescription('Lock a channel to make it read-only')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
  .addBooleanOption((opt) => opt.setName('help').setDescription('Show lock command help'))
  .addChannelOption((opt) => opt.setName('channel').setDescription('Lock specific channel'))
  .addStringOption((opt) =>
    opt.setName('time').setDescription('Lock duration (e.g. 10m, 1h, 1d, 1w, 1mo, 1y)'),
  );

/* ── SLASH EXECUTE ───────────────────────────────────────────────────────── */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);

  const showHelp = interaction.options.getBoolean('help');

  const selectedChannel = interaction.options.getChannel('channel');
  const targetChannel = selectedChannel || interaction.channel;

  const timeString = interaction.options.getString('time');
  const time = timeString ? parseDuration(timeString) : null;

  if (!canManageChannels(guild, member)) {
    return interaction.reply({
      components: [buildNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  if (showHelp) {
    return interaction.reply({
      components: [buildLockHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });

  try {
    const lockableChannelTypes: ChannelType[] = [
      ChannelType.GuildText,
      ChannelType.GuildVoice,
      ChannelType.GuildAnnouncement,
      ChannelType.GuildStageVoice,
      ChannelType.GuildForum,
      ChannelType.GuildMedia,
      ChannelType.PublicThread,
      ChannelType.PrivateThread,
      ChannelType.AnnouncementThread,
    ];

    if (!lockableChannelTypes.includes(targetChannel.type)) {
      return interaction.editReply({
        components: [
          buildClearErrorUI(
            interaction.client,
            guild,
            'Invalid Channel',
            'That channel type cannot be locked.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    // ── Validate time format BEFORE locking ──────────────────────────
    if (timeString !== null && time === null) {
      return interaction.editReply({
        components: [buildTimeFormatUI(interaction.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const everyoneRole = guild.roles.everyone;

    const overwrite = targetChannel.permissionOverwrites.cache.get(everyoneRole.id);

    if (overwrite?.deny.has(PermissionFlagsBits.SendMessages)) {
      return interaction.editReply({
        components: [
          buildClearErrorUI(
            interaction.client,
            guild,
            'Channel Already Locked',
            'That channel is already locked.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await targetChannel.permissionOverwrites.edit(everyoneRole, {
      SendMessages: false,
    });

    await interaction.editReply({
      components: [buildLockSuccessUI(interaction.client, guild, targetChannel)],
      flags: MessageFlags.IsComponentsV2,
    });

    if (time === null) return; // No time provided — permanent lock, keep SuccessUI

    // ── Schedule auto-unlock ─────────────────────────────────────────
    setTimeout(async () => {
      try {
        await targetChannel.permissionOverwrites.edit(everyoneRole, {
          SendMessages: true,
        });

        await interaction.followUp({
          components: [buildUnlockUI(interaction.client, guild, targetChannel)],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });

        await interaction.editReply({
          components: [buildLockSuccessUI(interaction.client, guild, targetChannel, time)],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch (err) {
        logger.error(`[Lock Command Unlock] ${(err as Error).message}`);
      }
    }, time * 1000);
  } catch (err) {
    logger.error(`[Lock Command] ${(err as Error).message}`);

    return interaction.editReply({
      components: [
        buildClearErrorUI(interaction.client, guild, 'Lock Failed', 'Failed to lock the channel.'),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

/* ── PREFIX EXECUTE ──────────────────────────────────────────────────────── */
export async function executePrefix(message: any, args: string[]) {
  // ── Help ──────────────────────────────────────────────────────────
  if (args[0] === 'help') {
    return message.reply({
      components: [buildLockHelpUI(message.client, message.guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guild = message.guild;

  // ── Resolve target channel ────────────────────────────────────────
  const targetChannel = message.mentions.channels.first() || message.channel;

  // ── Resolve time ──────────────────────────────────────────────────
  // args[0] can be a time (e.g. "30m"), a channel mention, or nothing
  // args[1] can be a time when args[0] is a channel mention
  let time: number | null = null;

  if (args[0]) {
    const parsed = parseDuration(args[0]);
    if (parsed !== null) {
      time = parsed;
    } else if (args[1]) {
      time = parseDuration(args[1]) ?? null;
    }
  }

  // ── Validate time format ──────────────────────────────────────────
  if (args[0] && !message.mentions.channels.first() && time === null && args[0] !== 'help') {
    // User provided something that's neither a valid time nor a channel
    return message.reply({
      components: [buildTimeFormatUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // ── Lock channel ──────────────────────────────────────────────────
  await targetChannel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: false });
  await message.reply({
    components: [buildLockSuccessUI(message.client, guild, targetChannel)],
    flags: MessageFlags.IsComponentsV2,
  });

  if (time === null) return; // permanent lock, done

  // ── Schedule auto-unlock ──────────────────────────────────────────
  setTimeout(async () => {
    try {
      await targetChannel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: true });
      await message.reply({
        components: [buildUnlockUI(message.client, guild, targetChannel)],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err) {
      logger.error(`[Lock Prefix Unlock] ${(err as Error).message}`);
    }
  }, time * 1000);
}
