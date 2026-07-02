import {
  ChannelType,
  ContainerBuilder,
  GuildMember,
  PermissionFlagsBits,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  VoiceChannel,
} from 'discord.js';

import { icons } from '@/utils/icons';
import {
  deleteTempVoiceSession,
  getTempVoiceSession,
  getTempVoiceSettings,
  saveTempVoiceSession,
} from '@/tempvoice/db/tempvoiceDb';
import {
  applyOwnerPermissions,
  applyPrivacyOverwrites,
  canJoinChannel,
  privacyLabel,
  setUserBlocked,
  setUserTrust,
} from '@/tempvoice/permissions';
import { censorChannelName, resolveChannelName } from '@/tempvoice/templates';
import { tvError, tvInfo, tvSuccess } from '@/tempvoice/replies';
import type { PrivacyMode, TempVoiceSession } from '@/tempvoice/types';
import { destroyWaitingRoom, ensureWaitingRoom } from '@/tempvoice/waitingRoom';
import { deleteTempChannelResources } from '@/tempvoice/lifecycle';

export async function actionSetName(
  member: GuildMember,
  channel: VoiceChannel,
  session: TempVoiceSession,
  name: string,
) {
  const settings = await getTempVoiceSettings(member.guild.id);
  const resolved = censorChannelName(name.trim(), settings.censorNames).slice(0, 100);

  if (!resolved.trim()) {
    return tvError('Channel name cannot be empty.');
  }

  try {
    await channel.setName(resolved);
    return tvSuccess(`Channel renamed to **${resolved}**.`);
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    if (msg.includes('RATE_LIMIT') || msg.includes('rate limit')) {
      return tvError(
        'Discord limits channel renames to **2 per 10 minutes**. Please wait and try again.',
      );
    }
    return tvError(`Failed to rename channel: ${msg}`);
  }
}

export async function actionSetLimit(
  channel: VoiceChannel,
  session: TempVoiceSession,
  limit: number,
) {
  if (limit < 0 || limit > 99) {
    return tvError('User limit must be between **0** (unlimited) and **99**.');
  }

  await channel.setUserLimit(limit);
  session.userLimit = limit;
  await saveTempVoiceSession(session);
  return tvSuccess(limit === 0 ? 'User limit removed (unlimited).' : `User limit set to **${limit}**.`);
}

export async function actionSetPrivacy(
  channel: VoiceChannel,
  session: TempVoiceSession,
  privacy: PrivacyMode,
) {
  session.privacy = privacy;
  await applyPrivacyOverwrites(channel, session);
  await saveTempVoiceSession(session);
  return tvSuccess(`Privacy set to **${privacyLabel(privacy)}**.`);
}

export async function actionToggleWaiting(
  member: GuildMember,
  channel: VoiceChannel,
  session: TempVoiceSession,
) {
  if (session.waitingRoomChannelId) {
    await destroyWaitingRoom(member.guild, session);
    session.waitingRoomChannelId = null;
    await saveTempVoiceSession(session);
    return tvSuccess('Waiting room **disabled**.');
  }

  const waitingId = await ensureWaitingRoom(member.guild, channel, session);
  session.waitingRoomChannelId = waitingId;
  await saveTempVoiceSession(session);
  return tvSuccess('Waiting room **enabled**. New joiners may be held until you accept them.');
}

export async function actionCreateChat(
  member: GuildMember,
  channel: VoiceChannel,
  session: TempVoiceSession,
) {
  if (session.threadId) {
    const existing = member.guild.channels.cache.get(session.threadId);
    if (existing) {
      return tvInfo(`Chat thread already exists: <#${session.threadId}>`);
    }
  }

  try {
    const starter = await channel.send({
      content: `Private chat for **${channel.name}** — only channel members can see this thread.`,
    });

    const thread = await starter.startThread({
      name: `${channel.name} Chat`.slice(0, 100),
      autoArchiveDuration: 60,
    });

    session.threadId = thread.id;
    await saveTempVoiceSession(session);
    return tvSuccess(`Private chat created: <#${thread.id}>`);
  } catch (err: any) {
    return tvError(`Could not create chat thread: ${err?.message ?? err}`);
  }
}

export async function actionTrust(
  channel: VoiceChannel,
  session: TempVoiceSession,
  userId: string,
) {
  if (userId === session.ownerId) {
    return tvError('The owner is always trusted.');
  }

  if (!session.trustedUserIds.includes(userId)) {
    session.trustedUserIds.push(userId);
    session.blockedUserIds = session.blockedUserIds.filter((id) => id !== userId);
    await setUserTrust(channel, userId, true);
    await saveTempVoiceSession(session);
  }

  return tvSuccess(`<@${userId}> is now **trusted**.`);
}

export async function actionUntrust(
  channel: VoiceChannel,
  session: TempVoiceSession,
  userId: string,
) {
  session.trustedUserIds = session.trustedUserIds.filter((id) => id !== userId);
  await setUserTrust(channel, userId, false);
  await saveTempVoiceSession(session);
  return tvSuccess(`<@${userId}> is no longer trusted.`);
}

export async function actionBlock(
  channel: VoiceChannel,
  session: TempVoiceSession,
  userId: string,
) {
  if (userId === session.ownerId) {
    return tvError('You cannot block yourself.');
  }

  if (!session.blockedUserIds.includes(userId)) {
    session.blockedUserIds.push(userId);
    session.trustedUserIds = session.trustedUserIds.filter((id) => id !== userId);
    await setUserBlocked(channel, userId, true);
    await saveTempVoiceSession(session);
  }

  const target = await channel.guild.members.fetch(userId).catch(() => null);
  if (target?.voice.channelId === channel.id) {
    await target.voice.disconnect('Blocked from temp voice channel');
  }

  return tvSuccess(`<@${userId}> has been **blocked**.`);
}

export async function actionUnblock(
  channel: VoiceChannel,
  session: TempVoiceSession,
  userId: string,
) {
  session.blockedUserIds = session.blockedUserIds.filter((id) => id !== userId);
  await setUserBlocked(channel, userId, false);
  await saveTempVoiceSession(session);
  return tvSuccess(`<@${userId}> has been **unblocked**.`);
}

export async function actionInvite(member: GuildMember, targetId: string, channel: VoiceChannel) {
  const target = await member.guild.members.fetch(targetId).catch(() => null);
  if (!target) return tvError('User not found in this server.');

  try {
    const invite = await channel.createInvite({ maxAge: 600, maxUses: 1, unique: true });
    await target.send(
      `${member} invited you to **${channel.name}** in **${member.guild.name}**.\n${invite.url}`,
    );
  } catch {
    return tvError('Could not DM the user. They may have DMs disabled.');
  }

  if (target.voice.channelId !== channel.id && target.voice.channel) {
    if (member.guild.members.me?.permissions.has(PermissionFlagsBits.MoveMembers)) {
      await target.voice.setChannel(channel).catch(() => undefined);
    }
  }

  return tvSuccess(`Invite sent to **${target.user.tag}**.`);
}

export async function actionKick(
  channel: VoiceChannel,
  session: TempVoiceSession,
  userId: string,
  actorId: string,
) {
  if (userId === session.ownerId) {
    return tvError('You cannot kick the channel owner.');
  }

  const target = await channel.guild.members.fetch(userId).catch(() => null);
  if (!target?.voice.channelId || target.voice.channelId !== channel.id) {
    return tvError('That user is not in your voice channel.');
  }

  await target.voice.disconnect('Kicked from temp voice channel');
  return tvSuccess(`<@${userId}> was kicked from the channel.`);
}

export async function actionSetRegion(
  channel: VoiceChannel,
  session: TempVoiceSession,
  region: string,
) {
  const rtcRegion = region === 'automatic' ? null : region;
  await channel.setRTCRegion(rtcRegion);
  session.region = rtcRegion;
  await saveTempVoiceSession(session);
  return tvSuccess(`Region set to **${region === 'automatic' ? 'Automatic' : region}**.`);
}

export async function actionClaim(
  member: GuildMember,
  channel: VoiceChannel,
  session: TempVoiceSession,
) {
  if (!session.claimable) {
    return tvError('This channel is not claimable. The owner is still present or has not left.');
  }

  session.ownerId = member.id;
  session.claimable = false;
  await applyOwnerPermissions(channel, member.id);
  await applyPrivacyOverwrites(channel, session);
  await saveTempVoiceSession(session);
  return tvSuccess('You are now the **owner** of this channel.');
}

export async function actionTransfer(
  channel: VoiceChannel,
  session: TempVoiceSession,
  newOwnerId: string,
) {
  const newOwner = await channel.guild.members.fetch(newOwnerId).catch(() => null);
  if (!newOwner?.voice.channelId || newOwner.voice.channelId !== channel.id) {
    return tvError('The new owner must be in your voice channel.');
  }

  session.ownerId = newOwnerId;
  session.claimable = false;
  await applyOwnerPermissions(channel, newOwnerId);
  await applyPrivacyOverwrites(channel, session);
  await saveTempVoiceSession(session);
  return tvSuccess(`Ownership transferred to <@${newOwnerId}>.`);
}

export async function actionDelete(
  guild: any,
  channel: VoiceChannel,
  session: TempVoiceSession,
) {
  await deleteTempChannelResources(guild, session);
  return tvSuccess('Channel deleted.');
}

export async function actionReset(
  member: GuildMember,
  channel: VoiceChannel,
  session: TempVoiceSession,
) {
  const settings = await getTempVoiceSettings(member.guild.id);
  const name = resolveChannelName(
    settings.nameTemplate,
    member,
    1,
    settings.censorNames,
  );

  session.privacy = settings.defaultPrivacy;
  session.userLimit = settings.defaultLimit;
  session.trustedUserIds = [];
  session.blockedUserIds = [];
  session.password = null;
  session.region = null;
  session.bitrate = settings.defaultBitrate;

  await channel.setName(name).catch(() => undefined);
  await channel.setUserLimit(settings.defaultLimit).catch(() => undefined);
  await channel.setBitrate(settings.defaultBitrate).catch(() => undefined);
  await channel.setRTCRegion(null).catch(() => undefined);
  await applyPrivacyOverwrites(channel, session);
  await saveTempVoiceSession(session);

  return tvSuccess('Channel settings reset to server defaults.');
}

export async function actionPassword(
  session: TempVoiceSession,
  password: string | null,
) {
  session.password = password?.trim() || null;
  await saveTempVoiceSession(session);
  return password
    ? tvSuccess('Password set. Users can join with `/tempvoice join`.')
    : tvSuccess('Password removed.');
}

export async function actionBitrate(
  channel: VoiceChannel,
  session: TempVoiceSession,
  bitrate: number,
) {
  const max = channel.guild.maximumBitrate;
  const value = Math.min(Math.max(bitrate, 8000), max);

  await channel.setBitrate(value);
  session.bitrate = value;
  await saveTempVoiceSession(session);
  return tvSuccess(`Bitrate set to **${Math.round(value / 1000)} kbps**.`);
}

export function buildInfoUI(
  client: any,
  member: GuildMember,
  channel: VoiceChannel,
  session: TempVoiceSession,
) {
  const owner = client.users.cache.get(session.ownerId);
  const icon = member.guild.iconURL({ size: 256 }) ?? client.user.displayAvatarURL({ size: 256 });

  const lines = [
    `**- ${icons.voice} Temp Voice Info**`,
    `> **Channel:** ${channel.name}`,
    `> **Owner:** ${owner ? owner.tag : `<@${session.ownerId}>`}`,
    `> **Privacy:** ${privacyLabel(session.privacy)}`,
    `> **Limit:** ${session.userLimit || 'Unlimited'}`,
    `> **Region:** ${session.region ?? 'Automatic'}`,
    `> **Bitrate:** ${session.bitrate ? `${Math.round(session.bitrate / 1000)} kbps` : 'Default'}`,
    `> **Trusted:** ${session.trustedUserIds.length}`,
    `> **Blocked:** ${session.blockedUserIds.length}`,
    `> **Password:** ${session.password ? 'Set' : 'None'}`,
    `> **Waiting room:** ${session.waitingRoomChannelId ? 'On' : 'Off'}`,
    `> **Claimable:** ${session.claimable ? 'Yes' : 'No'}`,
  ];

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}

export async function actionFind(guild: any, targetId: string) {
  const member = await guild.members.fetch(targetId).catch(() => null);
  if (!member) return tvError('User not found.');

  const channel = member.voice.channel;
  if (!channel) return tvInfo(`**${member.user.tag}** is not in a voice channel.`);

  const session = await getTempVoiceSession(channel.id);
  const suffix = session ? ' (temporary channel)' : '';
  return tvInfo(`**${member.user.tag}** is in **${channel.name}**${suffix}.`);
}

export async function actionJoin(
  member: GuildMember,
  password: string,
) {
  const channel = member.voice.channel;
  if (!channel) {
    return tvError('Join a locked temporary voice channel area first, or be near one.');
  }

  // Search locked temp channels in guild the user might want to join
  const sessions = await import('@/tempvoice/db/tempvoiceDb').then((m) =>
    m.listGuildTempVoiceSessions(member.guild.id),
  );

  const locked = sessions.filter(
    (s) => s.privacy === 'locked' && s.password && s.channelId !== channel.id,
  );

  let targetSession: TempVoiceSession | undefined = sessions.find(
    (s) => s.channelId === channel.id && s.privacy === 'locked',
  );

  if (!targetSession) {
    targetSession = locked.find((s) => s.password === password);
  }

  if (!targetSession) {
    return tvError('No locked channel found for that password.');
  }

  if (targetSession.password !== password) {
    return tvError('Incorrect password.');
  }

  const targetChannel = member.guild.channels.cache.get(targetSession.channelId) as VoiceChannel;
  if (!targetChannel) return tvError('That channel no longer exists.');

  const check = canJoinChannel(member, targetSession);
  if (!check.ok && !targetSession.password) {
    return tvError(check.reason ?? 'Cannot join channel.');
  }

  await member.voice.setChannel(targetChannel);
  return tvSuccess(`Joined **${targetChannel.name}**.`);
}
