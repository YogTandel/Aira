import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { createUserPlaylist } from '@/music/playlists';

export async function run(source: any, name: string) {
  const userId = source.user?.id ?? source.author?.id;
  const result = await createUserPlaylist(userId, name);

  if (!result.ok) {
    const message =
      result.reason === 'exists'
        ? `${icons.cross} You already have a playlist named **${name.trim()}**.`
        : result.reason === 'limit_reached'
          ? `${icons.cross} You can only have **20** playlists. Delete one first.`
          : result.reason === 'name_too_long'
            ? `${icons.cross} Playlist name must be **32 characters** or less.`
            : `${icons.cross} Provide a valid playlist name.`;

    return source.reply(buildSimpleReply(message, false));
  }

  return source.reply(
    buildSimpleReply(`${icons.music} Created playlist **${result.playlist.name}**.`, false),
  );
}

export async function execute(interaction: any) {
  const name = interaction.options.getString('name', true);
  return run(interaction, name);
}

export async function executePrefix(message: any, args: string[]) {
  return run(message, args.join(' '));
}
