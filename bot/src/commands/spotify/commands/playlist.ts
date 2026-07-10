import { getSpotifyLink } from '@/music/spotify/db';
import { queueSpotifyTracks } from '@/music/spotify/queueTracks';
import {
  fetchPlaylistTracks,
  fetchSpotifyPlaylists,
  findPlaylistByName,
} from '@/music/spotify/userApi';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

const MAX_TRACKS = 100;

export async function run(source: any, name: string) {
  const userId = source.user?.id ?? source.author?.id;
  const isSlash = Boolean(source.deferReply);

  if (!(await getSpotifyLink(userId))) {
    const err = buildSimpleReply(
      `${icons.cross} No Spotify account linked. Run \`/spotify link\` first.`,
      isSlash,
    );
    return source.reply(err);
  }

  if (!name.trim()) {
    return source.reply(
      buildSimpleReply(`${icons.cross} Provide a playlist name.`, isSlash),
    );
  }

  if (isSlash) await source.deferReply();

  try {
    const playlist = await findPlaylistByName(userId, name);
    if (!playlist) {
      const err = buildSimpleReply(
        `${icons.cross} No playlist matching **${name.trim()}**.`,
        false,
      );
      return isSlash ? source.editReply(err) : source.reply(err);
    }

    const tracks = await fetchPlaylistTracks(userId, playlist.id, MAX_TRACKS);
    return queueSpotifyTracks(source, tracks, playlist.name);
  } catch (err) {
    const payload = buildSimpleReply(`${icons.cross} ${(err as Error).message}`, false);
    return isSlash || source.deferred || source.replied
      ? source.editReply(payload)
      : source.reply(payload);
  }
}

export async function execute(interaction: any) {
  const name = interaction.options.getString('name', true);
  return run(interaction, name);
}

export async function executePrefix(message: any, args: string[]) {
  return run(message, args.join(' '));
}

export async function autocompletePlaylists(interaction: any) {
  const userId = interaction.user.id;
  if (!(await getSpotifyLink(userId))) {
    return interaction.respond([]);
  }

  try {
    const focused = interaction.options.getFocused(true);
    const query = String(focused.value ?? '').toLowerCase();
    const page = await fetchSpotifyPlaylists(userId, 25, 0);
    const matches = page.items
      .filter((p) => !query || p.name.toLowerCase().includes(query))
      .slice(0, 25)
      .map((p) => ({
        name: `${p.name} (${p.trackCount})`.slice(0, 100),
        value: p.name.slice(0, 100),
      }));
    return interaction.respond(matches);
  } catch {
    return interaction.respond([]);
  }
}
