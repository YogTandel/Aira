import {
  ContainerBuilder,
  MessageFlags,
  TextDisplayBuilder,
} from 'discord.js';

import { deleteSpotifyLink, getSpotifyLink } from '@/music/spotify/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

async function sendSpotifyUnlinkedDm(
  user: { send: (payload: any) => Promise<unknown>; id: string },
  displayName?: string | null,
) {
  try {
    const nameLine = displayName ? `> Was linked as **${displayName}**` : null;
    const container = new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${icons.tick} **Spotify unlinked**`,
          ``,
          nameLine,
          `> Your Spotify account is no longer connected to Aira.`,
          `> Run \`/spotify link\` anytime to connect again.`,
        ]
          .filter(Boolean)
          .join('\n'),
      ),
    );

    await user.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    logger.warn(`[Spotify] Could not DM unlink notice to ${user.id}: ${(err as Error).message}`);
  }
}

export async function execute(interaction: any) {
  const existing = await getSpotifyLink(interaction.user.id);
  const removed = await deleteSpotifyLink(interaction.user.id);

  if (removed) {
    void sendSpotifyUnlinkedDm(interaction.user, existing?.displayName);
  }

  return interaction.reply(
    buildSimpleReply(
      removed
        ? `${icons.tick} Your Spotify account has been unlinked. Check your DMs.`
        : `${icons.cross} No Spotify account is linked.`,
      true,
    ),
  );
}

export async function executePrefix(message: any) {
  const existing = await getSpotifyLink(message.author.id);
  const removed = await deleteSpotifyLink(message.author.id);

  if (removed) {
    void sendSpotifyUnlinkedDm(message.author, existing?.displayName);
  }

  return message.reply(
    buildSimpleReply(
      removed
        ? `${icons.tick} Your Spotify account has been unlinked. Check your DMs.`
        : `${icons.cross} No Spotify account is linked.`,
      false,
    ),
  );
}

export async function requireLinked(userId: string) {
  return getSpotifyLink(userId);
}
