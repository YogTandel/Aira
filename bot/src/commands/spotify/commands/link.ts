import { MessageFlags } from 'discord.js';

import { buildSpotifyLinkReply } from '@/commands/spotify/ui';
import { createSpotifyAuthUrl, getSpotifyOAuthConfig } from '@/music/spotify/oauth';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  if (!getSpotifyOAuthConfig()) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Spotify linking is not configured. Set \`SPOTIFY_REDIRECT_URI\` and credentials.`,
        true,
      ),
    );
  }

  const url = await createSpotifyAuthUrl(interaction.user.id);
  if (!url) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Could not create Spotify link URL.`, true),
    );
  }

  return interaction.reply(buildSpotifyLinkReply(url));
}

export async function executePrefix(message: any) {
  if (!getSpotifyOAuthConfig()) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Spotify linking is not configured. Set \`SPOTIFY_REDIRECT_URI\` and credentials.`,
        false,
      ),
    );
  }

  const url = await createSpotifyAuthUrl(message.author.id);
  if (!url) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Could not create Spotify link URL.`, false),
    );
  }

  // Prefix can't be ephemeral — send a short public tip + DM the link button if possible
  try {
    await message.author.send(buildSpotifyLinkReply(url));
    return message.reply(
      buildSimpleReply(
        `${icons.tick} Check your DMs for the Spotify link button.`,
        false,
      ),
    );
  } catch {
    return message.reply({
      ...buildSpotifyLinkReply(url),
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
