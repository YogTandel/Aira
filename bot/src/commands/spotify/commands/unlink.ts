import { deleteSpotifyLink, getSpotifyLink } from '@/music/spotify/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  const removed = await deleteSpotifyLink(interaction.user.id);
  return interaction.reply(
    buildSimpleReply(
      removed
        ? `${icons.tick} Your Spotify account has been unlinked.`
        : `${icons.cross} No Spotify account is linked.`,
      true,
    ),
  );
}

export async function executePrefix(message: any) {
  const removed = await deleteSpotifyLink(message.author.id);
  return message.reply(
    buildSimpleReply(
      removed
        ? `${icons.tick} Your Spotify account has been unlinked.`
        : `${icons.cross} No Spotify account is linked.`,
      false,
    ),
  );
}

export async function requireLinked(userId: string) {
  return getSpotifyLink(userId);
}
