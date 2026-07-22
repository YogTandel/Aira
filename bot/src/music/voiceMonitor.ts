import {
  getMusicSettings,
  hasMusicPanel,
  isMusicPanelChannel,
  isStay247Enabled,
} from '@/music/db/musicDb';
import {
  clearEmptyVcTimeout,
  clearPausedForEmptyVc,
  markPausedForEmptyVc,
  scheduleEmptyVcLeave,
  wasPausedForEmptyVc,
} from '@/music/leaveTimeouts';
import {
  editNowPlayingState,
  resolveMusicardBuffer,
  stopNowPlayingUpdater,
} from '@/music/nowPlayingCard';
import { syncPanelIdle } from '@/music/panel';
import { isWorkerBot } from '@/config/botRole';
import { syncFleetPlayerState } from '@/music/fleet/workerControl';
import { clearVoiceChannelStatus, setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { getPlayer } from '@/music/utils';
import { logger } from '@/utils/logger';
import { handleLastfmListenerJoin, handleLastfmListenerLeave } from '@/music/lastfm/manager';

/** Prefer voiceStates cache (worker intents); fall back to channel.members. */
export function countHumansInVoiceChannel(
  guild: any,
  voiceChannelId: string,
  voiceChannel?: any,
  botUserId?: string,
) {
  try {
    const states = guild?.voiceStates?.cache;
    if (states?.filter) {
      return states.filter((vs: any) => {
        if (vs.channelId !== voiceChannelId) return false;
        const uid = vs.id;
        if (botUserId && uid === botUserId) return false;
        // Workers often lack GuildMembers — vs.member can be null for humans.
        if (vs.member) return !vs.member.user?.bot;
        return Boolean(uid);
      }).size;
    }
  } catch {
    // fall through
  }

  if (!voiceChannel?.members) return 0;
  return voiceChannel.members.filter((member: any) => {
    if (botUserId && member.id === botUserId) return false;
    return !member.user?.bot;
  }).size;
}

export async function stopPlaybackClearQueue(client: any, player: any, destroy = false) {
  stopNowPlayingUpdater(player);
  clearEmptyVcTimeout(player.guildId);
  clearPausedForEmptyVc(player.guildId);
  player.queueEndedByUser = 'empty_vc';

  if (typeof player.queue?.clear === 'function') {
    player.queue.clear();
  }

  if (player.playing || player.paused) {
    try {
      player.stop();
    } catch {
      // ignore
    }
  }

  if (isWorkerBot()) {
    await setIdleVoiceStatus(client, player);
    void syncFleetPlayerState(client, player.guildId);
    if (destroy) {
      player.destroy();
    }
    return;
  }

  const settings = await getMusicSettings(player.guildId);
  const musicard = resolveMusicardBuffer(player);

  if (player.message && !isMusicPanelChannel(settings, player.textChannel)) {
    await editNowPlayingState(player.message, musicard, {
      kind: 'disabled',
      label: 'Stopped',
    }).catch(() => null);
  }

  if (hasMusicPanel(settings)) {
    await syncPanelIdle(client, player.guildId);
  }

  await setIdleVoiceStatus(client, player);

  if (destroy) {
    player.destroy();
  }
}

async function resolveVoiceChannel(client: any, guildId: string, voiceChannelId: string) {
  const guild =
    client.guilds.cache.get(guildId) ?? (await client.guilds.fetch(guildId).catch(() => null));
  if (!guild) return { guild: null, voiceChannel: null };

  const voiceChannel =
    guild.channels.cache.get(voiceChannelId) ??
    (await guild.channels.fetch(voiceChannelId).catch(() => null));

  if (!voiceChannel?.isVoiceBased?.()) return { guild, voiceChannel: null };
  return { guild, voiceChannel };
}

/**
 * Soundy-style empty VC: pause → 30s grace → destroy (unless 24/7).
 * Rejoin within grace → resume.
 */
export async function handleVoiceChannelOccupancy(client: any, guildId: string) {
  const player = getPlayer(client, guildId);
  if (!player?.connected) return;
  if (!player.voiceChannel) return;

  const { guild, voiceChannel } = await resolveVoiceChannel(
    client,
    guildId,
    player.voiceChannel,
  );
  if (!guild || !voiceChannel) return;

  const humans = countHumansInVoiceChannel(
    guild,
    player.voiceChannel,
    voiceChannel,
    client.user?.id,
  );
  const stay247 = await isStay247Enabled(guildId);

  if (humans > 0) {
    clearEmptyVcTimeout(guildId);
    if (wasPausedForEmptyVc(guildId) && player.paused) {
      try {
        player.pause(false);
      } catch (err) {
        logger.warn(`[Music] resume after empty-VC failed in ${guildId}:`, err);
      }
    }
    clearPausedForEmptyVc(guildId);
    return;
  }

  // No humans in bot VC
  if (!player.current || (!player.playing && !player.paused)) {
    if (!stay247) {
      await stopPlaybackClearQueue(client, player, true);
    }
    return;
  }

  if (player.playing) {
    try {
      player.pause(true);
      markPausedForEmptyVc(guildId);
    } catch (err) {
      logger.warn(`[Music] pause for empty-VC failed in ${guildId}:`, err);
    }
  } else if (player.paused) {
    markPausedForEmptyVc(guildId);
  }

  if (stay247) {
    clearEmptyVcTimeout(guildId);
    return;
  }

  scheduleEmptyVcLeave(guildId, async () => {
    const current = getPlayer(client, guildId);
    if (!current?.connected) return;

    const { guild: g, voiceChannel: vc } = await resolveVoiceChannel(
      client,
      guildId,
      current.voiceChannel,
    );
    if (!g || !vc) return;

    const stillEmpty =
      countHumansInVoiceChannel(g, current.voiceChannel, vc, client.user?.id) === 0;
    if (!stillEmpty) {
      clearPausedForEmptyVc(guildId);
      return;
    }

    await stopPlaybackClearQueue(client, current, true);
  });
}

/** @deprecated Prefer handleVoiceChannelOccupancy — kept for any stray imports. */
export async function checkEmptyVoiceChannel(client: any, guildId: string) {
  return handleVoiceChannelOccupancy(client, guildId);
}

export function registerMusicVoiceMonitor(client: any) {
  client.on('voiceStateUpdate', async (oldState: any, newState: any) => {
    try {
      const guildId = newState.guild?.id ?? oldState.guild?.id;
      if (!guildId) return;

      const player = getPlayer(client, guildId);
      if (!player) return;

      const botId = client.user?.id;
      // Bot kicked / left VC entirely — clear song title (needs Manage Channels once disconnected).
      if (
        botId &&
        oldState?.id === botId &&
        oldState?.channelId &&
        !newState?.channelId
      ) {
        clearEmptyVcTimeout(guildId);
        clearPausedForEmptyVc(guildId);
        const channelId = oldState.channelId ?? player._lastVoiceChannelId;
        await clearVoiceChannelStatus(client, channelId).catch(() => null);
        try {
          if (getPlayer(client, guildId)) player.destroy();
        } catch {
          // ignore
        }
        return;
      }

      // Ignore mute/deaf-only updates (Soundy Listener).
      if (oldState?.channelId === newState?.channelId) return;

      const botChannelId = player.voiceChannel;
      const affectedChannel =
        oldState.channelId === botChannelId || newState.channelId === botChannelId;
      if (!affectedChannel) return;

      // Last.fm: a human joined/left the bot's VC mid-track.
      if (newState?.id && newState.id !== botId && !newState.member?.user?.bot) {
        if (newState.channelId === botChannelId && oldState.channelId !== botChannelId) {
          void handleLastfmListenerJoin(guildId, newState.id).catch(() => null);
        } else if (oldState.channelId === botChannelId && newState.channelId !== botChannelId) {
          void handleLastfmListenerLeave(guildId, newState.id).catch(() => null);
        }
      }

      await handleVoiceChannelOccupancy(client, guildId);
    } catch {
      // ignore transient voice state errors
    }
  });
}
