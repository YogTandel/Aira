import {
  ChannelType,
  Client,
  Guild,
  GuildMember,
  PermissionFlagsBits,
  VoiceChannel,
} from 'discord.js';

import { logger } from '@/utils/logger';
import {
  countGuildSessions,
  deleteTempVoiceSession,
  getTempVoiceSession,
  getTempVoiceSettings,
  listGuildTempVoiceSessions,
  saveTempVoiceSession,
} from '@/tempvoice/db/tempvoiceDb';
import {
  applyAccessRoles,
  applyOwnerPermissions,
  applyPrivacyOverwrites,
  buildSyncedOverwrites,
  canJoinChannel,
} from '@/tempvoice/permissions';
import { resolveChannelName } from '@/tempvoice/templates';
import type { TempVoiceSession } from '@/tempvoice/types';
import { postInterfaceMessage } from './interface';
import { sendWaitingRequestPrompt, shouldMoveToWaiting } from '@/tempvoice/waitingRoom';

export async function deleteTempChannelResources(guild: Guild, session: TempVoiceSession) {
  if (session.threadId) {
    const thread = guild.channels.cache.get(session.threadId);
    await thread?.delete().catch(() => undefined);
  }

  if (session.waitingRoomChannelId) {
    const waiting = guild.channels.cache.get(session.waitingRoomChannelId);
    await waiting?.delete().catch(() => undefined);
  }

  const channel = guild.channels.cache.get(session.channelId);
  if (channel) {
    await channel.delete('Temp voice channel empty').catch(() => undefined);
  }

  await deleteTempVoiceSession(session.channelId);
}

export async function createTempVoiceChannel(
  member: GuildMember,
  settings: Awaited<ReturnType<typeof getTempVoiceSettings>>,
): Promise<TempVoiceSession | null> {
  const guild = member.guild;
  const me = guild.members.me;

  if (!me?.permissions.has(PermissionFlagsBits.ManageChannels | PermissionFlagsBits.Connect)) {
    logger.warn(`[TempVoice] Missing permissions in ${guild.id}`);
    return null;
  }

  const categoryId = settings.categoryId ?? undefined;
  const index = (await countGuildSessions(guild.id)) + 1;
  const name = resolveChannelName(
    settings.nameTemplate,
    member,
    index,
    settings.censorNames,
  );

  const overwrites = buildSyncedOverwrites(guild, settings);

  const channel = await guild.channels.create({
    name,
    type: ChannelType.GuildVoice,
    parent: categoryId,
    userLimit: settings.defaultLimit,
    bitrate: settings.defaultBitrate,
    permissionOverwrites: overwrites.length ? overwrites : undefined,
    position: settings.position === 'top' ? 0 : undefined,
  });

  const session: TempVoiceSession = {
    channelId: channel.id,
    guildId: guild.id,
    ownerId: member.id,
    privacy: settings.defaultPrivacy,
    userLimit: settings.defaultLimit,
    region: null,
    bitrate: settings.defaultBitrate,
    trustedUserIds: [],
    blockedUserIds: [],
    password: null,
    waitingRoomChannelId: null,
    threadId: null,
    interfaceMessageId: null,
    claimable: false,
    createdAt: new Date().toISOString(),
  };

  await applyOwnerPermissions(channel as VoiceChannel, member.id);
  await applyAccessRoles(channel as VoiceChannel, settings.accessRoleIds);
  await applyPrivacyOverwrites(channel as VoiceChannel, session);
  await saveTempVoiceSession(session);

  await member.voice.setChannel(channel).catch(async () => {
    await channel.delete('Could not move member').catch(() => undefined);
    await deleteTempVoiceSession(channel.id);
    return null;
  });

  if (settings.greetingText) {
    try {
      await (channel as VoiceChannel).send({ content: settings.greetingText });
    } catch {
      // VC text may be unavailable
    }
  }

  if (settings.interfaceEnabled) {
    const posted = await postInterfaceMessage(guild, channel as VoiceChannel, session, settings);
    if (!posted) {
      logger.warn(
        `[TempVoice] Could not post interface for channel ${channel.id} in guild ${guild.id}`,
      );
    }
  }

  return session;
}

async function handleJoinCreator(oldState: any, newState: any) {
  const member = newState.member as GuildMember | null;
  if (!member || member.user.bot) return;
  if (!newState.channelId || oldState.channelId === newState.channelId) return;

  const settings = await getTempVoiceSettings(newState.guild.id);
  if (!settings.creatorChannelId || newState.channelId !== settings.creatorChannelId) return;

  await createTempVoiceChannel(member, settings);
}

async function handleTempChannelJoin(oldState: any, newState: any) {
  const member = newState.member as GuildMember | null;
  if (!member || member.user.bot) return;
  if (!newState.channelId) return;

  const session = await getTempVoiceSession(newState.channelId);
  if (!session) return;

  const channel = newState.guild.channels.cache.get(session.channelId) as VoiceChannel | undefined;
  if (!channel) return;

  const check = canJoinChannel(member, session);
  if (!check.ok) {
    await member.voice.disconnect(check.reason ?? 'Access denied').catch(() => undefined);
    return;
  }

  if (shouldMoveToWaiting(session, member.id) && session.waitingRoomChannelId) {
    const waiting = newState.guild.channels.cache.get(session.waitingRoomChannelId);
    if (waiting && member.voice.channelId === session.channelId) {
      const moved = await member.voice.setChannel(waiting).then(() => true).catch(() => false);
      if (moved) {
        await sendWaitingRequestPrompt(newState.guild, session, member.id);
      }
    }
  }
}

async function handleLeaveTemp(oldState: any, newState: any) {
  if (!oldState.channelId) return;
  if (oldState.channelId === newState.channelId) return;

  const session = await getTempVoiceSession(oldState.channelId);
  if (!session) return;

  const channel = oldState.guild.channels.cache.get(session.channelId) as VoiceChannel | undefined;
  if (!channel) {
    await deleteTempVoiceSession(session.channelId);
    return;
  }

  const humans = channel.members.filter((m) => !m.user.bot);
  if (humans.size === 0) {
    await deleteTempChannelResources(oldState.guild, session);
    return;
  }

  if (oldState.memberId === session.ownerId) {
    session.claimable = true;
    await saveTempVoiceSession(session);
  }
}

export async function handleTempVoiceLifecycle(oldState: any, newState: any) {
  try {
    if (!newState.guild) return;

    await handleJoinCreator(oldState, newState);
    await handleTempChannelJoin(oldState, newState);
    await handleLeaveTemp(oldState, newState);
  } catch (err) {
    logger.error('[TempVoice lifecycle]', err);
  }
}

export async function cleanupStaleTempVoiceSessions(client: Client<true>) {
  try {
    for (const guild of client.guilds.cache.values()) {
      const sessions = await listGuildTempVoiceSessions(guild.id);
      for (const session of sessions) {
        const channel = guild.channels.cache.get(session.channelId);
        if (!channel) {
          await deleteTempVoiceSession(session.channelId);
          continue;
        }

        const vc = channel as VoiceChannel;
        const humans = vc.members.filter((m) => !m.user.bot);
        if (humans.size === 0) {
          await deleteTempChannelResources(guild, session);
        }
      }
    }
    logger.info('[TempVoice] Stale session cleanup complete');
  } catch (err) {
    logger.error('[TempVoice] Cleanup failed', err);
  }
}
