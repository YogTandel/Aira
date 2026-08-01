import { EmbedBuilder } from 'discord.js';

import type { SocialStreamSettings } from '@/db/schema';
import { isValidDiscordMediaUrl } from '@/music/albumArt';
import {
  applyPostTemplate,
  type PostTemplateVars,
} from '@/social/notify/stream/messageTemplate';
import type { NotifyContent } from '@/social/notify/types';

const IG_PINK = 0xe1306c;
const IG_ICON =
  'https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png';

function postTemplateVars(content: NotifyContent, linkUrl: string): PostTemplateVars {
  return {
    name: content.authorName ?? content.target,
    url: linkUrl,
    title: content.title,
    caption: content.description,
  };
}

function resolvePostMessage(settings?: SocialStreamSettings | null): string {
  return (
    settings?.postMessage?.trim() ||
    settings?.liveMessage?.trim() ||
    'New Instagram post just dropped!'
  );
}

/** Embed titles do not render Discord markdown — strip common markers. */
function plainEmbedTitle(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/_(.+?)_/g, '$1')
    .replace(/`(.+?)`/g, '$1')
    .trim();
}

function timeAgo(dateInput: string | Date): string {
  const seconds = Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000);
  if (!Number.isFinite(seconds) || seconds < 0) return 'just now';
  const intervals = [
    { label: 'year', seconds: 31536000 },
    { label: 'month', seconds: 2592000 },
    { label: 'week', seconds: 604800 },
    { label: 'day', seconds: 86400 },
    { label: 'hour', seconds: 3600 },
    { label: 'minute', seconds: 60 },
    { label: 'second', seconds: 1 },
  ];
  for (const i of intervals) {
    const count = Math.floor(seconds / i.seconds);
    if (count >= 1) return `${count} ${i.label}${count > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}

function truncateCaption(raw: string | undefined): string {
  const caption = raw?.trim() || '(No caption)';
  if (caption.length > 200) return `${caption.slice(0, 197)}...`;
  return caption;
}

function resolveImageUrl(content: NotifyContent): string | undefined {
  const type = String(content.mediaType ?? '').toUpperCase();
  let url: string | undefined;
  if (type === 'IMAGE' || type === 'CAROUSEL_ALBUM') {
    url = content.mediaUrl || content.thumbnailUrl;
  } else if (type === 'VIDEO') {
    url = content.thumbnailUrl;
  } else {
    url = content.thumbnailUrl || content.mediaUrl;
  }
  if (!url || !isValidDiscordMediaUrl(url)) return undefined;
  return url;
}

/**
 * Instagram alert: setup custom post message + role ping, Graph media embed.
 * Sent via channel.send (setup channel), not a webhook.
 */
export function buildInstagramAlertPayload(
  content: NotifyContent,
  settings?: SocialStreamSettings | null,
) {
  const linkUrl = content.originalUrl;
  const messageText = applyPostTemplate(
    resolvePostMessage(settings),
    postTemplateVars(content, linkUrl),
  );

  let roleMention = '';
  if (settings?.pingRoleId) {
    roleMention = `<@&${settings.pingRoleId}>`;
  }

  const postedAt = content.postedAt ? new Date(content.postedAt) : new Date();
  const clock = postedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Embed title uses the guild's custom post message (not a hardcoded reel string).
  const plainTitle = plainEmbedTitle(messageText);
  const embedTitle =
    plainTitle.length > 256 ? `${plainTitle.slice(0, 253)}...` : plainTitle;

  const embed = new EmbedBuilder()
    .setTitle(embedTitle || `New post from ${content.authorName ?? content.target}`)
    .setDescription(truncateCaption(content.description ?? content.title))
    .setURL(linkUrl)
    .setColor(IG_PINK)
    .addFields({
      name: '⠀',
      value: `[📲 **View on Instagram**](${linkUrl})`,
      inline: false,
    })
    .setFooter({
      text: `📸 Posted ${timeAgo(postedAt)} | ${clock}`,
      iconURL: IG_ICON,
    })
    .setTimestamp(new Date());

  const imageUrl = resolveImageUrl(content);
  if (imageUrl) embed.setImage(imageUrl);

  return {
    // Custom message lives in the embed title; content is only the optional role ping.
    content: roleMention || undefined,
    embeds: [embed],
    allowedMentions: settings?.pingRoleId ? { roles: [settings.pingRoleId] } : { parse: [] as [] },
  };
}
