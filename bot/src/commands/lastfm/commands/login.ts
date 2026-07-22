import { buildLastFmLinkReply } from '@/commands/lastfm/ui';
import { isLastFmConfigured } from '@/music/lastfm/client';
import { createLastFmAuthUrl } from '@/music/lastfm/oauth';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  if (!isLastFmConfigured()) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Last.fm is not configured on this bot.`, true),
    );
  }

  const url = await createLastFmAuthUrl(interaction.user.id);
  if (!url) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Could not create a Last.fm link URL.`, true));
  }

  return interaction.reply(buildLastFmLinkReply(url));
}

export async function executePrefix(message: any) {
  if (!isLastFmConfigured()) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Last.fm is not configured on this bot.`, false),
    );
  }

  const url = await createLastFmAuthUrl(message.author.id);
  if (!url) {
    return message.reply(buildSimpleReply(`${icons.cross} Could not create a Last.fm link URL.`, false));
  }

  // Prefix can't be ephemeral — send a short public tip + DM the link button if possible
  try {
    await message.author.send(buildLastFmLinkReply(url));
    return message.reply(buildSimpleReply(`${icons.tick} Check your DMs for the Last.fm link button.`, false));
  } catch {
    return message.reply(buildLastFmLinkReply(url, false));
  }
}
