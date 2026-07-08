import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

import { platformColors } from '@/social/embed/config';
import { rewriteUrl } from '@/social/embed/rewrite';
import type { NotifyContent } from '@/social/notify/types';

function fixedUrlFor(originalUrl: string): string {
  return rewriteUrl(originalUrl)?.fixedUrl ?? originalUrl;
}

function liveTitle(content: NotifyContent): string {
  switch (content.platform) {
    case 'youtube':
      return `🔴 ${content.authorName ?? content.target} is live on YouTube`;
    case 'twitch':
      return `🔴 ${content.authorName ?? content.target} is live on Twitch`;
    case 'kick':
      return `🔴 ${content.authorName ?? content.target} is live on Kick`;
    default:
      return content.title;
  }
}

export function buildAlertPayload(content: NotifyContent) {
  const fixed = fixedUrlFor(content.originalUrl);
  const color = platformColors[content.platform === 'x' ? 'x' : content.platform];

  const embed = new EmbedBuilder()
    .setURL(fixed)
    .setColor(color)
    .setTitle(
      content.kind === 'live' ? liveTitle(content) : content.title,
    );

  if (content.description) {
    embed.setDescription(
      content.description.length > 4096
        ? `${content.description.slice(0, 4093)}...`
        : content.description,
    );
  }

  if (content.authorName) {
    embed.setAuthor({
      name: content.authorName,
      url: content.originalUrl,
      iconURL: content.authorIconUrl,
    });
  }

  if (content.thumbnailUrl) {
    if (content.kind === 'live') {
      embed.setImage(content.thumbnailUrl);
    } else {
      embed.setImage(content.thumbnailUrl);
    }
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel('Open original')
      .setStyle(ButtonStyle.Link)
      .setURL(content.originalUrl),
    new ButtonBuilder()
      .setLabel('Open fixed embed')
      .setStyle(ButtonStyle.Link)
      .setURL(fixed),
  );

  return {
    content: fixed,
    embeds: [embed],
    components: [row],
  };
}
