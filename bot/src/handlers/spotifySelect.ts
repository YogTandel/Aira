import { beginSpotifyLoading } from '@/commands/spotify/ui';
import { SPOTIFY_PLAYLIST_SELECT_ID } from '@/commands/spotify/commands/playlists';
import { getSpotifyLink } from '@/music/spotify/db';
import { queueSpotifyTracks } from '@/music/spotify/queueTracks';
import { fetchPlaylistTracks, fetchSpotifyPlaylists } from '@/music/spotify/userApi';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function handleSpotifySelect(interaction: any): Promise<boolean> {
  if (interaction.customId !== SPOTIFY_PLAYLIST_SELECT_ID) return false;

  const playlistId = interaction.values?.[0];
  if (!playlistId) return true;

  const userId = interaction.user.id;
  if (!(await getSpotifyLink(userId))) {
    await interaction.reply(
      buildSimpleReply(
        `${icons.cross} No Spotify account linked. Run \`/spotify link\` first.`,
        true,
      ),
    );
    return true;
  }

  const loading = await beginSpotifyLoading(interaction, 'Spotify playlist');

  try {
    await loading.update('fetching');
    const page = await fetchSpotifyPlaylists(userId, 50, 0);
    const name =
      page.items.find((p) => p.id === playlistId)?.name ?? 'Spotify playlist';

    loading.setLabel(name);
    await loading.update('fetching');

    const tracks = await fetchPlaylistTracks(userId, playlistId, 100);
    await queueSpotifyTracks(interaction, tracks, name, loading);
  } catch (err) {
    await loading.finish(
      buildSimpleReply(`${icons.cross} ${(err as Error).message}`, false),
    );
  }

  return true;
}
