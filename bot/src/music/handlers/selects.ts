import { MessageFlags } from 'discord.js';

import { buildNowPlayingControlsOnly } from '@/commands/music/ui/buildNowPlayingUI';
import { mirrorPlayingViews } from '@/music/panel';
import {
  applyMusicFilter,
  getFilterLabel,
  getPlayerControlState,
  type MusicFilterId,
} from '@/music/playerControls';
import { addTrackToPlaylistById, trackFromPlayer } from '@/music/playlists';
import { PLAYLIST_SELECT_ID } from '@/music/ui/buildPlaylistUI';
import {
  assertSameVoice,
  getPlayer,
} from '@/music/utils';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function handleMusicSelect(interaction: any) {
  if (interaction.customId === PLAYLIST_SELECT_ID) {
    const player = getPlayer(interaction.client, interaction.guild.id);
    const track = player?.current;

    if (!track) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Nothing is playing anymore.`, true));
      return true;
    }

    const stored = trackFromPlayer(track);
    if (!stored) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Could not read this track.`, true));
      return true;
    }

    const playlistId = interaction.values[0];
    const result = await addTrackToPlaylistById(interaction.user.id, playlistId, stored);

    if (!result.ok) {
      const message =
        result.reason === 'duplicate'
          ? `${icons.cross} **${stored.title}** is already in that playlist.`
          : result.reason === 'track_limit'
            ? `${icons.cross} That playlist is full (**100** tracks max).`
            : `${icons.cross} Could not add to playlist.`;

      await interaction.update({
        content: message,
        components: [],
      });
      return true;
    }

    await interaction.update({
      content: `${icons.music} Added **${stored.title}** to **${result.playlistName}** (#${result.position}).`,
      components: [],
    });
    return true;
  }

  if (interaction.customId !== 'music:filters') return false;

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

  const filterId = interaction.values[0] as MusicFilterId;
  await applyMusicFilter(player, filterId);

  await interaction.update(
    buildNowPlayingControlsOnly(
      { kind: 'active', state: getPlayerControlState(player) },
      player,
    ),
  );

  await mirrorPlayingViews(interaction.client, player, interaction.message);

  const label = getFilterLabel(filterId === 'none' ? null : filterId);
  await interaction.followUp({
    content: `${icons.music} Audio filter set to **${label}**.`,
    flags: MessageFlags.Ephemeral,
  });

  return true;
}
