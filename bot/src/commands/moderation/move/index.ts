import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildMoveHelpUI } from '@/commands/moderation/move/ui/HelpUI';
import { buildMoveErrorUI } from '@/commands/moderation/move/ui/ErrorUI';
import { buildMoveSuccessUI } from '@/commands/moderation/move/ui/SuccessUI';
import { buildNoPermissionUI } from '@/commands/moderation/move/ui/NoPermissionUI';

/* ── HELPERS ─────────────────────────────────────────────────────────────── */

/**
 * Check if the user has the necessary permissions to move members.
 */
function canMoveMembers(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const canMove = member.permissions.has(PermissionFlagsBits.MoveMembers);
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  return isOwner || isAdmin || canMove;
}

function isVoiceChannel(channel: any): boolean {
  return channel?.type === ChannelType.GuildVoice || channel?.type === ChannelType.GuildStageVoice;
}

async function resolveMember(guild: any, userOrId: any) {
  const id = typeof userOrId === 'string' ? userOrId : userOrId?.id;
  if (!id) return null;

  return guild.members.fetch(id).catch(() => null);
}

async function resolvePrefixChannel(message: any, args: string[], targetUserId: string) {
  const mentionedChannel = message.mentions.channels.first();
  if (mentionedChannel) return mentionedChannel;

  const channelIds = args.filter((arg) => /^\d{17,20}$/.test(arg) && arg !== targetUserId);

  for (const channelId of channelIds) {
    const channel = await message.guild.channels.fetch(channelId).catch(() => null);
    if (channel) return channel;
  }

  return null;
}

async function resolvePrefixTargetUser(message: any, args: string[]) {
  const mentionedUsers = [...message.mentions.users.values()];
  if (mentionedUsers[0]) return mentionedUsers[0];

  const userId = args.find((arg) => /^\d{17,20}$/.test(arg));
  if (!userId) return null;

  return message.client.users.fetch(userId).catch(() => null);
}

async function resolvePrefixDestination(message: any, args: string[], targetUserId: string) {
  const channel = await resolvePrefixChannel(message, args, targetUserId);
  if (channel) return channel;

  const mentionedUsers = [...message.mentions.users.values()].filter(
    (user) => user.id !== targetUserId,
  );
  const targetVoiceUser = mentionedUsers[0];

  if (!targetVoiceUser) return null;

  const targetVoiceMember = await resolveMember(message.guild, targetVoiceUser.id);
  return targetVoiceMember?.voice?.channel ?? null;
}

async function moveMember(targetMember: any, channel: any, reason: string) {
  await targetMember.voice.setChannel(channel, reason);
}

/* ── COMMAND DATA ────────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('move')
  .setDescription('Move a member to another voice channel')
  .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers)
  .addUserOption((opt) => opt.setName('user').setDescription('User you want to move'))
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('The channel you want to move the user to')
      .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice),
  )
  .addUserOption((opt) =>
    opt
      .setName('target_user')
      .setDescription("Move the user to this member's current voice channel"),
  )
  .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information'));

/* ── SLASH EXECUTE ───────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const targetUser = interaction.options.getUser('user');
  const targetVoiceUser = interaction.options.getUser('target_user');
  const showHelp = interaction.options.getBoolean('help');
  const targetChannel = interaction.options.getChannel('channel');

  /**
   * PERMISSION CHECK (Move Members or Admin)
   */
  if (!canMoveMembers(guild, member)) {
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
      components: [buildMoveHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  if (!targetUser) {
    return interaction.reply({
      components: [
        buildMoveErrorUI(
          interaction.client,
          guild,
          'Missing User',
          'Please provide the member you want to move.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });

  try {
    const targetMember = await resolveMember(guild, targetUser);

    if (!targetMember) {
      return interaction.editReply({
        components: [
          buildMoveErrorUI(
            interaction.client,
            guild,
            'Member Not Found',
            'That user is not in this server.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (!targetMember.voice?.channel) {
      return interaction.editReply({
        components: [
          buildMoveErrorUI(
            interaction.client,
            guild,
            'Member Not Connected',
            'This member is not connected to a voice channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    let destination = targetChannel;

    if (!destination && targetVoiceUser) {
      const targetVoiceMember = await resolveMember(guild, targetVoiceUser);
      destination = targetVoiceMember?.voice?.channel ?? null;
    }

    if (!destination) {
      return interaction.editReply({
        components: [
          buildMoveErrorUI(
            interaction.client,
            guild,
            'Missing Destination',
            'Please provide a voice channel or a target user connected to voice.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (!isVoiceChannel(destination)) {
      return interaction.editReply({
        components: [
          buildMoveErrorUI(
            interaction.client,
            guild,
            'Invalid Channel',
            'Destination must be a voice or stage channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (targetMember.voice.channelId === destination.id) {
      return interaction.editReply({
        components: [
          buildMoveErrorUI(
            interaction.client,
            guild,
            'Already In Channel',
            'This member is already in that mentioned voice channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const botMember = await guild.members.fetchMe();
    if (!canMoveMembers(guild, botMember)) {
      return interaction.editReply({
        components: [
          buildMoveErrorUI(
            interaction.client,
            guild,
            'Bot Missing Permission',
            'I need the `Move Members` permission to move users.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await moveMember(targetMember, destination, `Moved by ${interaction.user.tag}`);

    return interaction.editReply({
      components: [
        buildMoveSuccessUI(
          interaction.client,
          guild,
          targetMember.user,
          destination,
          interaction.user,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error(`[Move Command] ${(err as Error).message}`);
    return interaction.editReply({
      components: [
        buildMoveErrorUI(
          interaction.client,
          guild,
          'Move Failed',
          'Failed to move the member. Check my voice permissions and channel access.',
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
  if (!canMoveMembers(guild, member)) {
    return message.reply({
      components: [buildNoPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * HELP
   */
  if (args[0] === 'help' || args.length === 0) {
    return message.reply({
      components: [buildMoveHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  try {
    const targetUser = await resolvePrefixTargetUser(message, args);

    if (!targetUser) {
      return message.reply({
        components: [
          buildMoveErrorUI(
            message.client,
            guild,
            'Missing User',
            'Please mention or provide the ID of the member to move.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    const targetMember = await resolveMember(guild, targetUser);

    if (!targetMember) {
      return message.reply({
        components: [
          buildMoveErrorUI(
            message.client,
            guild,
            'Member Not Found',
            'That user is not in this server.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (!targetMember.voice?.channel) {
      return message.reply({
        components: [
          buildMoveErrorUI(
            message.client,
            guild,
            'Member Not Connected',
            'This member is not connected to a voice channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    const destination = await resolvePrefixDestination(message, args, targetUser.id);

    if (!destination) {
      return message.reply({
        components: [
          buildMoveErrorUI(
            message.client,
            guild,
            'Missing Destination',
            'Mention a voice channel, provide a voice channel ID, or mention another user in voice.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (!isVoiceChannel(destination)) {
      return message.reply({
        components: [
          buildMoveErrorUI(
            message.client,
            guild,
            'Invalid Channel',
            'Destination must be a voice or stage channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (targetMember.voice.channelId === destination.id) {
      return message.reply({
        components: [
          buildMoveErrorUI(
            message.client,
            guild,
            'Already In Channel',
            'This member is already in that mentioned voice channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    const botMember = await guild.members.fetchMe();
    if (!canMoveMembers(guild, botMember)) {
      return message.reply({
        components: [
          buildMoveErrorUI(
            message.client,
            guild,
            'Bot Missing Permission',
            'I need the `Move Members` permission to move users.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    await moveMember(targetMember, destination, `Moved by ${message.author.tag}`);

    return message.reply({
      components: [
        buildMoveSuccessUI(message.client, guild, targetMember.user, destination, message.author),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error(`[Move Prefix] ${(err as Error).message}`);
    return message.reply({
      components: [
        buildMoveErrorUI(
          message.client,
          guild,
          'Move Failed',
          'Failed to move the member. Check my voice permissions and channel access.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }
}
