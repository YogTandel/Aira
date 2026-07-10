import { beginSpotifyLoading } from '@/commands/spotify/ui';
import { getSpotifyLink } from '@/music/spotify/db';
import { queueSpotifyTracks } from '@/music/spotify/queueTracks';
import { fetchLikedTracks } from '@/music/spotify/userApi';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

const MAX_TRACKS = 100;

export async function run(source: any) {
  const userId = source.user?.id ?? source.author?.id;
  const isSlash = Boolean(source.deferReply);

  if (!(await getSpotifyLink(userId))) {
    return source.reply(
      buildSimpleReply(
        `${icons.cross} No Spotify account linked. Run \`/spotify link\` first.`,
        isSlash,
      ),
    );
  }

  const loading = await beginSpotifyLoading(source, 'Liked Songs');

  try {
    await loading.update('fetching');
    const tracks = await fetchLikedTracks(userId, MAX_TRACKS);
    return queueSpotifyTracks(source, tracks, 'Liked Songs', loading);
  } catch (err) {
    return loading.finish(
      buildSimpleReply(`${icons.cross} ${(err as Error).message}`, false),
    );
  }
}

export async function execute(interaction: any) {
  return run(interaction);
}

export async function executePrefix(message: any) {
  return run(message);
}
