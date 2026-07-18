import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  editNowPlayingState,
  resolveMusicardBuffer,
  stopNowPlayingUpdater,
} from '@/music/nowPlayingCard';
import { syncPanelIdle } from '@/music/panel';
import { hasMusicPanel, isStay247Enabled, getMusicSettings } from '@/music/db/musicDb';
import { stopPlaybackClearQueue } from '@/music/voiceMonitor';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { tryFleetMusicAction } from '@/music/fleet/commandBridge';
import { assertPlayer, assertSameVoice, assertVoice } from '@/music/utils';

export async function run(source: any) {
  const fleet = await tryFleetMusicAction(source, 'stop');
  if (fleet.handled) return fleet.reply;

  const member =
    source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;

  const voice = assertVoice(member);
  if (!voice.ok) return source.reply(voice.error);

  const playerResult = assertPlayer(client, guildId);
  if (!playerResult.ok) return source.reply(playerResult.error);

  const same = assertSameVoice(member, playerResult.player);
  if (!same.ok) return source.reply(same.error);

  const player = playerResult.player;
  const musicard = resolveMusicardBuffer(player);
  const stay247 = await isStay247Enabled(guildId);

  player.queueEndedByUser = 'stop';

  if (stay247) {
    await stopPlaybackClearQueue(client, player, false);
    return source.reply(
      buildSimpleReply(`${icons.music} Stopped playback and cleared the queue.`, false),
    );
  }

  stopNowPlayingUpdater(player);

  if (player.message) {
    await editNowPlayingState(player.message, musicard, {
      kind: 'disabled',
      label: 'Stopped',
    }).catch(() => null);
  }

  // Clear live state first — syncPanelIdle refuses to idle while current is playing.
  player.playing = false;
  player.paused = false;
  player.current = null;

  const settings = await getMusicSettings(guildId);
  if (hasMusicPanel(settings)) {
    await syncPanelIdle(client, guildId);
  }

  await setIdleVoiceStatus(client, player);
  player.destroy();

  return source.reply(
    buildSimpleReply(`${icons.music} Stopped playback and cleared the queue.`, false),
  );
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
