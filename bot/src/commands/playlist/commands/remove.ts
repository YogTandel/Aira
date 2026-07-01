import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { removeTrackFromPlaylist } from '@/music/playlists';

export async function run(source: any, name: string, position: number) {
  const userId = source.user?.id ?? source.author?.id;
  const result = await removeTrackFromPlaylist(userId, name, position);

  if (!result.ok) {
    const message =
      result.reason === 'not_found'
        ? `${icons.cross} No playlist named **${name.trim()}**.`
        : result.reason === 'invalid_position'
          ? `${icons.cross} Invalid track number. Use \`/playlist view <name>\`.`
          : `${icons.cross} Could not remove track.`;

    return source.reply(buildSimpleReply(message, false));
  }

  return source.reply(
    buildSimpleReply(`${icons.music} Removed **${result.title}** from **${name.trim()}**.`, false),
  );
}

export async function execute(interaction: any) {
  const name = interaction.options.getString('name', true);
  const position = interaction.options.getInteger('position', true);
  return run(interaction, name, position);
}

export async function executePrefix(message: any, args: string[]) {
  const position = Number.parseInt(args.pop() ?? '', 10);
  const name = args.join(' ');

  if (!name || !Number.isFinite(position) || position < 1) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Usage: \`playlist remove <name> <position>\``, false),
    );
  }

  return run(message, name, position);
}
