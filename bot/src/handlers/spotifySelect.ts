import { getSpotifyLink } from '@/music/spotify/db';
import { queueSpotifyTracks } from '@/music/spotify/queueTracks';
import { fetchPlaylistTracks, fetchSpotifyPlaylists } from '@/music/spotify/userApi';
import { SPOTIFY_PLAYLIST_SELECT_ID } from '@/commands/spotify/commands/playlists';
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

  await interaction.deferReply({ ephemeral: false });

  try {
    const page = await fetchSpotifyPlaylists(userId, 50, 0);
    let name =
      page.items.find((p) => p.id === playlistId)?.name ??
      'Spotify playlist';

    // If not on first page, still play by id
    if (!page.items.some((p) => p.id === playlistId)) {
      name = 'Spotify playlist';
    }

    const tracks = await fetchPlaylistTracks(userId, playlistId, 100);
    // Adapt interaction to look like a deferred slash for queueSpotifyTracks
    await queueSpotifyTracks(interaction, tracks, name);
  } catch (err) {
    await interaction.editReply(
      buildSimpleReply(`${icons.cross} ${(err as Error).message}`, false),
    );
  }

  return true;
}
