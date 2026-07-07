import {
  editNowPlayingState,
  resolveMusicardBuffer,
  stopNowPlayingUpdater,
} from '@/music/nowPlayingCard';
import { syncPanelIdle } from '@/music/panel';
import { isWorkerBot } from '@/config/botRole';
import { syncFleetPlayerState } from '@/music/fleet/workerControl';
import {
  getMusicSettings,
  hasMusicPanel,
  isMusicPanelChannel,
  isStay247Enabled,
} from '@/music/db/musicDb';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { getPlayer } from '@/music/utils';

export function countHumansInVoiceChannel(voiceChannel: any) {
  if (!voiceChannel?.members) return 0;
  return voiceChannel.members.filter((member: any) => !member.user.bot).size;
}

export async function stopPlaybackClearQueue(client: any, player: any, destroy = false) {
  stopNowPlayingUpdater(player);
  player.queueEndedByUser = 'empty_vc';

  if (typeof player.queue?.clear === 'function') {
    player.queue.clear();
  }

  if (player.playing || player.paused) {
    player.stop();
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

export async function checkEmptyVoiceChannel(client: any, guildId: string) {
  const player = getPlayer(client, guildId);
  if (!player?.connected) return;
  if (!player.current || (!player.playing && !player.paused)) return;

  const guild = client.guilds.cache.get(guildId) ?? (await client.guilds.fetch(guildId).catch(() => null));
  if (!guild) return;

  const voiceChannel =
    guild.channels.cache.get(player.voiceChannel) ??
    (await guild.channels.fetch(player.voiceChannel).catch(() => null));

  if (!voiceChannel?.isVoiceBased?.()) return;

  if (countHumansInVoiceChannel(voiceChannel) > 0) return;

  const stay247 = await isStay247Enabled(guildId);
  await stopPlaybackClearQueue(client, player, !stay247);
}

export function registerMusicVoiceMonitor(client: any) {
  client.on('voiceStateUpdate', async (oldState: any, newState: any) => {
    try {
      const guildId = newState.guild?.id ?? oldState.guild?.id;
      if (!guildId) return;

      const player = getPlayer(client, guildId);
      if (!player) return;

      const botChannelId = player.voiceChannel;
      const affectedChannel =
        oldState.channelId === botChannelId ||
        newState.channelId === botChannelId;

      if (!affectedChannel) return;

      await checkEmptyVoiceChannel(client, guildId);
    } catch {
      // ignore transient voice state errors
    }
  });
}
