import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

import { platformColors } from '@/social/embed/config';
import { rewriteUrl } from '@/social/embed/rewrite';
import { isValidDiscordMediaUrl, safeDiscordMediaUrl } from '@/music/albumArt';
import type { SocialStreamSettings } from '@/db/schema';
import { buildInstagramAlertPayload } from '@/social/notify/ui/buildInstagramAlert';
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

function authorUrl(content: NotifyContent): string {
  switch (content.platform) {
    case 'youtube':
      return `https://www.youtube.com/channel/${content.target}`;
    case 'twitch':
      return `https://twitch.tv/${content.target}`;
    case 'kick':
      return `https://kick.com/${content.target}`;
    case 'x':
      return `https://x.com/${content.target}`;
    case 'instagram':
      return `https://www.instagram.com/${content.target}/`;
    default:
      return content.originalUrl;
  }
}

export function buildAlertPayload(
  content: NotifyContent,
  settings?: SocialStreamSettings | null,
) {
  const useOfficial =
    content.platform === 'youtube' || content.platform === 'twitch';
  const linkUrl = useOfficial
    ? content.originalUrl
    : fixedUrlFor(content.originalUrl);

  if (content.platform === 'instagram') {
    return buildInstagramAlertPayload(content, settings);
  }

  const color = platformColors[content.platform === 'x' ? 'x' : content.platform];

  const embed = new EmbedBuilder()
    .setURL(linkUrl)
    .setColor(color)
    .setTitle(content.title);

  if (content.kind === 'live') {
    const liveText = liveDescription(content);
    if (liveText) embed.setDescription(liveText);
  } else if (content.kind === 'premiere' && content.description) {
    embed.setDescription(content.description);
  } else if (content.kind === 'short' && content.description) {
    embed.setDescription(content.description);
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
      url: authorUrl(content),
      ...(isValidDiscordMediaUrl(content.authorIconUrl)
        ? { iconURL: safeDiscordMediaUrl(content.authorIconUrl) }
        : {}),
    });
  }

  if (isValidDiscordMediaUrl(content.thumbnailUrl)) {
    embed.setImage(safeDiscordMediaUrl(content.thumbnailUrl));
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel('Open original')
      .setStyle(ButtonStyle.Link)
      .setURL(content.originalUrl),
  );

  if (!useOfficial && linkUrl !== content.originalUrl) {
    row.addComponents(
      new ButtonBuilder()
        .setLabel('Open fixed embed')
        .setStyle(ButtonStyle.Link)
        .setURL(linkUrl),
    );
  }

  return {
    // YouTube/Twitch: official URL so Discord unfurls natively.
    // Kick/X/Instagram: keep fixer hosts for embed support.
    content: linkUrl,
    embeds: [embed],
    components: [row],
  };
}
