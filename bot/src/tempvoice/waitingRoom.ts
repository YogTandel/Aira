import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  VoiceChannel,
} from 'discord.js';

import type { TempVoiceSession } from '@/tempvoice/types';

export async function ensureWaitingRoom(
  guild: any,
  mainChannel: VoiceChannel,
  session: TempVoiceSession,
): Promise<string> {
  if (session.waitingRoomChannelId) {
    const existing = guild.channels.cache.get(session.waitingRoomChannelId);
    if (existing) return existing.id;
  }

  const waiting = await guild.channels.create({
    name: `⏳ ${mainChannel.name}`.slice(0, 100),
    type: ChannelType.GuildVoice,
    parent: mainChannel.parentId ?? undefined,
    userLimit: 0,
    permissionOverwrites: [
      {
        id: guild.roles.everyone.id,
        deny: [PermissionFlagsBits.Connect],
        allow: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: session.ownerId,
        allow: [
          PermissionFlagsBits.Connect,
          PermissionFlagsBits.MoveMembers,
          PermissionFlagsBits.ViewChannel,
        ],
      },
      {
        id: guild.members.me!.id,
        allow: [
          PermissionFlagsBits.Connect,
          PermissionFlagsBits.MoveMembers,
          PermissionFlagsBits.ManageChannels,
          PermissionFlagsBits.ViewChannel,
        ],
      },
    ],
  });

  return waiting.id;
}

export async function destroyWaitingRoom(guild: any, session: TempVoiceSession) {
  if (!session.waitingRoomChannelId) return;

  const ch = guild.channels.cache.get(session.waitingRoomChannelId);
  if (ch) {
    await ch.delete('TempVoice waiting room disabled').catch(() => undefined);
  }
}

export async function acceptFromWaitingRoom(
  guild: any,
  session: TempVoiceSession,
  userId: string,
) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return false;

  const main = guild.channels.cache.get(session.channelId) as VoiceChannel | undefined;
  if (!main) return false;

  if (member.voice.channelId !== session.waitingRoomChannelId) return false;

  await member.voice.setChannel(main);
  return true;
}

export async function denyFromWaitingRoom(guild: any, session: TempVoiceSession, userId: string) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return false;

  if (member.voice.channelId !== session.waitingRoomChannelId) return false;

  await member.voice.disconnect('Denied from waiting room');
  return true;
}

export async function sendWaitingRequestPrompt(
  guild: any,
  session: TempVoiceSession,
  userId: string,
) {
  const main = guild.channels.cache.get(session.channelId) as VoiceChannel | undefined;
  if (!main) return false;

  const ownerInChannel = main.members.has(session.ownerId);
  if (!ownerInChannel) return false;

  try {
    await main.send({
      content:
        `🔔 <@${session.ownerId}> waiting room request from <@${userId}> for **${main.name}**.\n` +
        `Use the buttons below to accept or deny.`,
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`tv:waiting:accept:${userId}:${session.channelId}`)
            .setLabel('Accept')
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId(`tv:waiting:deny:${userId}:${session.channelId}`)
            .setLabel('Deny')
            .setStyle(ButtonStyle.Danger),
        ),
      ],
    });
    return true;
  } catch {
    return false;
  }
}

export function shouldMoveToWaiting(
  session: TempVoiceSession,
  userId: string,
): boolean {
  if (!session.waitingRoomChannelId) return false;
  if (userId === session.ownerId) return false;
  if (session.trustedUserIds.includes(userId)) return false;
  return true;
}
