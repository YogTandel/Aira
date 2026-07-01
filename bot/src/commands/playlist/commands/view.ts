import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  getPlaylistByName,
  getPlaylistTracks,
  listUserPlaylists,
} from '@/music/playlists';

function formatTrackList(tracks: Awaited<ReturnType<typeof getPlaylistTracks>>) {
  if (!tracks.length) return '> *No tracks yet — use the playlist button while a song is playing.*';

  return tracks
    .map((track, index) => `> **${index + 1}.** ${track.title} — ${track.author}`)
    .join('\n');
}

export async function run(source: any, name?: string | null) {
  const userId = source.user?.id ?? source.author?.id;

  if (!name?.trim()) {
    const playlists = await listUserPlaylists(userId);
    if (!playlists.length) {
      return source.reply(
        buildSimpleReply(
          `${icons.music} You have no playlists yet.\n> Create one with \`/playlist create <name>\`.`,
          false,
        ),
      );
    }

    const lines = playlists.map(
      (playlist) => `> **${playlist.name}** — ${playlist.trackCount} track(s)`,
    );

    return source.reply(
      buildSimpleReply(
        [`${icons.music} **Your playlists**`, ...lines, `> Use \`/playlist view <name>\` for tracks.`].join(
          '\n',
        ),
        false,
      ),
    );
  }

  const playlist = await getPlaylistByName(userId, name);
  if (!playlist) {
    return source.reply(
      buildSimpleReply(`${icons.cross} No playlist named **${name.trim()}**.`, false),
    );
  }

  const tracks = await getPlaylistTracks(playlist.id);

  return source.reply(
    buildSimpleReply(
      [
        `${icons.music} **${playlist.name}** (${tracks.length} track${tracks.length === 1 ? '' : 's'})`,
        formatTrackList(tracks),
        `> Play with \`/playlist play ${playlist.name}\``,
      ].join('\n'),
      false,
    ),
  );
}

export async function execute(interaction: any) {
  const name = interaction.options.getString('name');
  return run(interaction, name);
}

export async function executePrefix(message: any, args: string[]) {
  return run(message, args.join(' ') || null);
}
