import { logger } from '@/utils/logger';
import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { buildUnlockHelpUI } from '@/commands/moderation/unlock/ui/HelpUI';
import { buildUnlockSuccessUI } from '@/commands/moderation/unlock/ui/SuccessUI';
import { buildUnlockErrorUI } from '@/commands/moderation/unlock/ui/ErrorUI';
import { buildUnlockTimeFormatUI } from '@/commands/moderation/unlock/ui/TimeFormatUI';
import { buildUnlockLockUI } from '@/commands/moderation/unlock/ui/LockUI';
import { buildUnlockNoPermissionUI } from '@/commands/moderation/unlock/ui/NoPermissionUI';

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
  .setName('unlock')
  .setDescription('Unlock a channel to allow members to send messages')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
  .addBooleanOption((opt) => opt.setName('help').setDescription('Show unlock command help'))
  .addChannelOption((opt) => opt.setName('channel').setDescription('Unlock specific channel'))
  .addStringOption((opt) =>
    opt.setName('time').setDescription('Auto-lock duration (e.g. 10m, 1h, 1d, 1w, 1mo, 1y)'),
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
      components: [buildUnlockNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  if (showHelp) {
    return interaction.reply({
      components: [buildUnlockHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });

  try {
    const unlockableChannelTypes: ChannelType[] = [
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

    if (!unlockableChannelTypes.includes(targetChannel.type)) {
      return interaction.editReply({
        components: [
          buildUnlockErrorUI(
            interaction.client,
            guild,
            'Invalid Channel',
            'That channel type cannot be unlocked.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    // ── Validate time format BEFORE unlocking ────────────────────────
    if (timeString !== null && time === null) {
      return interaction.editReply({
        components: [buildUnlockTimeFormatUI(interaction.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const everyoneRole = guild.roles.everyone;

    const overwrite = targetChannel.permissionOverwrites.cache.get(everyoneRole.id);

    // ── Check if already unlocked ────────────────────────────────────
    if (!overwrite?.deny.has(PermissionFlagsBits.SendMessages)) {
      return interaction.editReply({
        components: [
          buildUnlockErrorUI(
            interaction.client,
            guild,
            'Channel Not Locked',
            'That channel is already unlocked.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await targetChannel.permissionOverwrites.edit(everyoneRole, {
      SendMessages: null, // Remove the deny by setting to null
    });

    await interaction.editReply({
      components: [buildUnlockSuccessUI(interaction.client, guild, targetChannel)],
      flags: MessageFlags.IsComponentsV2,
    });

    if (time === null) return; // No time provided — keep success UI

    // ── Schedule auto-relock ─────────────────────────────────────────
    setTimeout(async () => {
      try {
        await targetChannel.permissionOverwrites.edit(everyoneRole, {
          SendMessages: false,
        });

        await interaction.followUp({
          components: [buildUnlockLockUI(interaction.client, guild, targetChannel)],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });

        await interaction.editReply({
          components: [buildUnlockSuccessUI(interaction.client, guild, targetChannel, time)],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch (err) {
        logger.error(`[Unlock Command Relock] ${(err as Error).message}`);
      }
    }, time * 1000);
  } catch (err) {
    logger.error(`[Unlock Command] ${(err as Error).message}`);

    return interaction.editReply({
      components: [
        buildUnlockErrorUI(
          interaction.client,
          guild,
          'Unlock Failed',
          'Failed to unlock the channel.',
        ),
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
      components: [buildUnlockHelpUI(message.client, message.guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guild = message.guild;

  // ── Resolve target channel ────────────────────────────────────────
  const targetChannel = message.mentions.channels.first() || message.channel;

  // ── Resolve time ──────────────────────────────────────────────────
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
    return message.reply({
      components: [buildUnlockTimeFormatUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // ── Unlock channel ────────────────────────────────────────────────
  await targetChannel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: null });
  await message.reply({
    components: [buildUnlockSuccessUI(message.client, guild, targetChannel)],
    flags: MessageFlags.IsComponentsV2,
  });

  if (time === null) return; // permanent unlock, done

  // ── Schedule auto-relock ──────────────────────────────────────────
  setTimeout(async () => {
    try {
      await targetChannel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: false });
      await message.reply({
        components: [buildUnlockLockUI(message.client, guild, targetChannel)],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err) {
      logger.error(`[Unlock Prefix Relock] ${(err as Error).message}`);
    }
  }, time * 1000);
}
