import { MessageFlags } from 'discord.js';

import { editNowPlayingState, resolveMusicardBuffer } from '@/music/nowPlayingCard';
import { adjustVolume, cycleLoop, getPlayerControlState } from '@/music/playerControls';
import { buildQueueReply } from '@/music/queueDisplay';
import { syncPanelIdle, mirrorPlayingViews } from '@/music/panel';
import {
  getMusicSettings,
  hasMusicPanel,
  isMusicPanelChannel,
  isStay247Enabled,
} from '@/music/db/musicDb';
import { refreshVolumeMusicards } from '@/music/refreshVolumeMusicards';
import { toggleFavorite } from '@/music/favorites';
import { trackFromPlayer } from '@/music/playlists';
import { buildPlaylistSelectRow } from '@/music/ui/buildPlaylistUI';
import { shufflePlayerQueue } from '@/music/shuffleQueue';
import { playPreviousTrack } from '@/music/trackHistory';
import { stopPlaybackClearQueue } from '@/music/voiceMonitor';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { assertSameVoice, getPlayer } from '@/music/utils';
import {
  buildNowPlayingCommandPayload,
  NP_TRACK_SELECT_ID,
} from '@/commands/music/ui/buildNowPlayingCommandUI';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

const VOLUME_STEP = 10;
const SEEK_STEP_MS = 10_000;

function isNowPlayingCommandMessage(message: any) {
  try {
    return JSON.stringify(message?.components ?? []).includes(NP_TRACK_SELECT_ID);
  } catch {
    return false;
  }
}

async function refreshControlMessage(interaction: any, player: any, musicard: any) {
  if (isNowPlayingCommandMessage(interaction.message)) {
    const payload = buildNowPlayingCommandPayload(player);
    if (payload) {
      await interaction.message.edit(payload).catch(() => null);
      return;
    }
  }

  await editNowPlayingState(
    interaction.message,
    musicard,
    { kind: 'active', state: getPlayerControlState(player) },
    player,
  );
  await mirrorPlayingViews(interaction.client, player, interaction.message);
}

export async function handleMusicButton(interaction: any) {
  const id = interaction.customId;
  if (!id.startsWith('music:')) return false;

  const action = id.split(':')[1];
  const player = getPlayer(interaction.client, interaction.guild.id);

  if (action === 'playlist') {
    const track = player?.current;
    if (!track) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Nothing is playing.`, true));
      return true;
    }

    const stored = trackFromPlayer(track);
    if (!stored) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Could not read this track.`, true));
      return true;
    }

    const selectRow = await buildPlaylistSelectRow(interaction.user.id);
    if (!selectRow) {
      await interaction.reply({
        content: `${icons.music} Create a playlist first with \`/playlist create <name>\`, then add **${stored.title}**.`,
        flags: MessageFlags.Ephemeral,
      });
      return true;
    }

    await interaction.reply({
      content: `${icons.music} Add **${stored.title}** to a playlist:`,
      components: [selectRow],
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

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
    const parts = id.split(':');
    const isPage = parts[2] === 'page';
    const page = isPage ? Math.max(0, parseInt(parts[3] ?? '0', 10)) : 0;

    const payload = buildQueueReply(interaction.guild, player, page, 'music:queue');
    if (!payload) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Nothing is playing.`, true));
      return true;
    }

    if (isPage) {
      await interaction.update(payload);
    } else {
      await interaction.reply(payload);
    }
    return true;
  }

  if (action === 'favorite') {
    const track = player.current;
    if (!track) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Nothing is playing.`, true));
      return true;
    }

    const result = await toggleFavorite(interaction.user.id, track);
    if (!result.ok) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Could not save favorite.`, true));
      return true;
    }

    const title = track.info?.title ?? 'this track';
    const message = result.favorited
      ? `${icons.music} Added **${title}** to your favorites.`
      : `${icons.music} Removed **${title}** from your favorites.`;

    await interaction.reply({
      content: message,
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  if (action === 'previous') {
    if (!playPreviousTrack(player)) {
      await interaction.reply(buildSimpleReply(`${icons.cross} No previous track.`, true));
      return true;
    }

    await interaction.deferUpdate();
    return true;
  }

  if (action === 'shuffle') {
    if (!shufflePlayerQueue(player)) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Queue is empty.`, true));
      return true;
    }

    await interaction.deferUpdate();
    await interaction.followUp({
      content: `${icons.music} Queue shuffled.`,
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  await interaction.deferUpdate();

  if (action === 'pause') {
    player.pause(true);
    await refreshControlMessage(interaction, player, musicard);
    return true;
  }

  if (action === 'resume') {
    player.pause(false);
    await refreshControlMessage(interaction, player, musicard);
    return true;
  }

  if (action === 'forward') {
    const duration = player.current?.info?.duration ?? 0;
    const position = player.position ?? 0;
    const nextPos = Math.min(
      duration > 0 ? duration - 1000 : position + SEEK_STEP_MS,
      position + SEEK_STEP_MS,
    );

    if (typeof player.seek === 'function' && nextPos > position) {
      player.seek(nextPos);
      await mirrorPlayingViews(interaction.client, player, interaction.message);
    }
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

  if (action === 'replay') {
    const position = player.position ?? 0;
    if (position > 3000 && typeof player.seek === 'function') {
      player.seek(0);
    } else {
      player.queueEndedByUser = 'replay';
      player.stop();
    }

    await mirrorPlayingViews(interaction.client, player, interaction.message);
    return true;
  }

  if (action === 'stop') {
    player.queueEndedByUser = 'stop';
    const stay247 = await isStay247Enabled(interaction.guild.id);
    const settings = await getMusicSettings(interaction.guild.id);

    if (stay247) {
      await stopPlaybackClearQueue(interaction.client, player, false);
      return true;
    }

    if (!isMusicPanelChannel(settings, interaction.channel.id)) {
      await editNowPlayingState(interaction.message, musicard, {
        kind: 'disabled',
        label: 'Stopped',
      });
    }

    // Clear live state first — syncPanelIdle refuses to idle while current is playing.
    player.playing = false;
    player.paused = false;
    player.current = null;

    if (hasMusicPanel(settings)) {
      await syncPanelIdle(interaction.client, interaction.guild.id);
    }

    await setIdleVoiceStatus(interaction.client, player);
    player.destroy();
    return true;
  }

  if (action === 'voldown' || action === 'volup') {
    adjustVolume(player, action === 'voldown' ? -VOLUME_STEP : VOLUME_STEP);
    if (isNowPlayingCommandMessage(interaction.message)) {
      const payload = buildNowPlayingCommandPayload(player);
      if (payload) await interaction.message.edit(payload).catch(() => null);
    } else {
      await refreshVolumeMusicards({
        client: interaction.client,
        guildId: interaction.guild.id,
        player,
        message: interaction.message,
      });
    }
    return true;
  }

  if (action === 'loop') {
    cycleLoop(player);
    await refreshControlMessage(interaction, player, musicard);
    return true;
  }

  return false;
}
