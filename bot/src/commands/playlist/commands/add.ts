import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { addTrackToUserPlaylist, trackFromPlayer } from '@/music/playlists';
import { resolveMusicQuery } from '@/music/resolve';
import { assertPlayer, assertVoice } from '@/music/utils';

export async function run(source: any, name: string, query?: string | null) {
  const userId = source.user?.id ?? source.author?.id;
  const client = source.client;
  const guildId = source.guild.id;

  let track = null;

  if (query?.trim()) {
    const riffy = client.riffy;
    if (!riffy) {
      return source.reply(buildSimpleReply(`${icons.cross} Music system is not ready yet.`, false));
    }

    const resolved = await resolveMusicQuery(riffy, query, source.user ?? source.author);
    if (!resolved.ok) {
      return source.reply(buildSimpleReply(`${icons.cross} Could not find that track.`, false));
    }

    const { tracks } = resolved.resolve;
    track = trackFromPlayer(tracks[0]);
  } else {
    const member = source.member ?? source.guild?.members?.cache?.get(userId);
    const voice = assertVoice(member);
    if (!voice.ok) return source.reply(voice.error);

    const playerResult = assertPlayer(client, guildId);
    if (!playerResult.ok) return source.reply(playerResult.error);

    track = trackFromPlayer(playerResult.player.current);
  }

  if (!track) {
    return source.reply(
      buildSimpleReply(
        `${icons.cross} Nothing to add. Play a song or provide a search query / URL.`,
        false,
      ),
    );
  }

  const result = await addTrackToUserPlaylist(userId, name, track);

  if (!result.ok) {
    const message =
      result.reason === 'not_found'
        ? `${icons.cross} No playlist named **${name.trim()}**. Create it with \`/playlist create\`.`
        : result.reason === 'duplicate'
          ? `${icons.cross} **${track.title}** is already in that playlist.`
          : result.reason === 'track_limit'
            ? `${icons.cross} That playlist is full (**100** tracks max).`
            : `${icons.cross} Could not add track.`;

    return source.reply(buildSimpleReply(message, false));
  }

  return source.reply(
    buildSimpleReply(
      `${icons.music} Added **${track.title}** to **${result.playlistName}** (#${result.position}).`,
      false,
    ),
  );
}

export async function execute(interaction: any) {
  const name = interaction.options.getString('name', true);
  const query = interaction.options.getString('query');
  return run(interaction, name, query);
}

export async function executePrefix(message: any, args: string[]) {
  const name = args.shift();
  if (!name) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Usage: \`playlist add <name> [query]\``, false),
    );
  }

  return run(message, name, args.join(' ') || null);
}
