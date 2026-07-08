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

function liveDescription(content: NotifyContent): string {
  const channel = content.authorName ?? content.target;
  switch (content.platform) {
    case 'youtube':
      return `🔴 ${channel} is live on YouTube`;
    case 'twitch':
      return `🔴 ${channel} is live on Twitch`;
    case 'kick':
      return `🔴 ${channel} is live on Kick`;
    default:
      return '';
  }
}

export function buildAlertPayload(content: NotifyContent) {
  const fixed = fixedUrlFor(content.originalUrl);
  const color = platformColors[content.platform === 'x' ? 'x' : content.platform];

  const embed = new EmbedBuilder()
    .setURL(fixed)
    .setColor(color)
    .setTitle(content.title);

  if (content.kind === 'live') {
    const liveText = liveDescription(content);
    if (liveText) embed.setDescription(liveText);
  } else if (content.description) {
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
