import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { deleteUserPlaylist } from '@/music/playlists';

export async function run(source: any, name: string) {
  const userId = source.user?.id ?? source.author?.id;
  const result = await deleteUserPlaylist(userId, name);

  if (!result.ok) {
    return source.reply(
      buildSimpleReply(`${icons.cross} No playlist named **${name.trim()}**.`, false),
    );
  }

  return source.reply(
    buildSimpleReply(`${icons.music} Deleted playlist **${result.name}**.`, false),
  );
}

export async function execute(interaction: any) {
  const name = interaction.options.getString('name', true);
  return run(interaction, name);
}

export async function executePrefix(message: any, args: string[]) {
  return run(message, args.join(' '));
}
