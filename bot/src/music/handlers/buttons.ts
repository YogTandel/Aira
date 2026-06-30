import {
  editNowPlayingState,
  resolveMusicardBuffer,
  stopNowPlayingUpdater,
  syncNowPlayingMessage,
} from '@/music/nowPlayingCard';
import {
  adjustVolume,
  cycleLoop,
  getPlayerControlState,
  toggleAutoplay,
} from '@/music/playerControls';
import { buildQueueReply } from '@/music/queueDisplay';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import {
  assertSameVoice,
  getPlayer,
} from '@/music/utils';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

const VOLUME_STEP = 10;

export async function handleMusicButton(interaction: any) {
  const id = interaction.customId;
  if (!id.startsWith('music:')) return false;

  const action = id.split(':')[1];
  const player = getPlayer(interaction.client, interaction.guild.id);

  if (!player) {
    await interaction.reply(buildSimpleReply(`${icons.cross} No active player.`, true));
    return true;
  }

  const same = assertSameVoice(interaction.member, player, true);
  if (!same.ok) {
    await interaction.reply(same.error);
    return true;
  }

  const musicard = resolveMusicardBuffer(player, interaction.message);

  if (action === 'queue') {
    const payload = buildQueueReply(interaction.guild, player);
    if (!payload) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Nothing is playing.`, true));
      return true;
    }

    await interaction.reply(payload);
    return true;
  }

  await interaction.deferUpdate();

  if (action === 'pause') {
    player.pause(true);
    await editNowPlayingState(
      interaction.message,
      musicard,
      { kind: 'active', state: getPlayerControlState(player) },
      player,
    );
    return true;
  }

  if (action === 'resume') {
    player.pause(false);
    await editNowPlayingState(
      interaction.message,
      musicard,
      { kind: 'active', state: getPlayerControlState(player) },
      player,
    );
    return true;
  }

  if (action === 'skip') {
    const isLastTrack = !player.queue?.length;
    player.queueEndedByUser = 'skip';
    player.stop();
    if (isLastTrack) {
      await editNowPlayingState(interaction.message, musicard, {
        kind: 'disabled',
        label: 'Skipped',
      });
    }
    return true;
  }

  if (action === 'stop') {
    player.queueEndedByUser = 'stop';
    stopNowPlayingUpdater(player);
    await editNowPlayingState(interaction.message, musicard, {
      kind: 'disabled',
      label: 'Stopped',
    });
    await setIdleVoiceStatus(interaction.client, player);
    player.destroy();
    return true;
  }

  if (action === 'voldown' || action === 'volup') {
    adjustVolume(player, action === 'voldown' ? -VOLUME_STEP : VOLUME_STEP);
    await syncNowPlayingMessage(interaction.message, player, { rerender: true });
    return true;
  }

  if (action === 'loop') {
    cycleLoop(player);
    await editNowPlayingState(
      interaction.message,
      musicard,
      { kind: 'active', state: getPlayerControlState(player) },
      player,
    );
    return true;
  }

  if (action === 'autoplay') {
    toggleAutoplay(player);
    await editNowPlayingState(
      interaction.message,
      musicard,
      { kind: 'active', state: getPlayerControlState(player) },
      player,
    );
    return true;
  }

  return false;
}
