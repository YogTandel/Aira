import { deleteLastFmLink } from '@/music/lastfm/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  const removed = await deleteLastFmLink(interaction.user.id);
  await interaction.reply(
    buildSimpleReply(
      removed
        ? `${icons.tick} Disconnected your Last.fm account.`
        : `${icons.info} You don't have a Last.fm account connected.`,
      true,
    ),
  );
}

export async function executePrefix(message: any) {
  const removed = await deleteLastFmLink(message.author.id);
  await message.reply(
    buildSimpleReply(
      removed
        ? `${icons.tick} Disconnected your Last.fm account.`
        : `${icons.info} You don't have a Last.fm account connected.`,
      false,
    ),
  );
}
