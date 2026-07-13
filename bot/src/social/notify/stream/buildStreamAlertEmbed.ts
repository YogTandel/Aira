import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

import type { SocialStreamSettings, SocialStreamSnapshot } from '@/db/schema';
import type { NotifyPlatform } from '@/social/notify/db';
import { platformColors } from '@/social/embed/config';
import {
  applyStreamTemplate,
  streamOfficialContentUrl,
  streamProfileUrl,
  templateVarsFromSnapshot,
  youtubeOfficialUrl,
  extractYoutubeVideoId,
} from '@/social/notify/stream/messageTemplate';

const OFFLINE_COLOR = 0x747f8d;

export type StreamAlertStatus = 'online' | 'offline';

function resolveWatchUrl(
  platform: NotifyPlatform,
  channelUrl: string,
  status: StreamAlertStatus,
  snapshot: SocialStreamSnapshot,
): string {
  if (platform === 'youtube') {
    const videoId =
      extractYoutubeVideoId(snapshot.vodUrl) ??
      (snapshot.vodId && /^[\w-]{11}$/.test(snapshot.vodId) ? snapshot.vodId : null);
    if (videoId) {
      return youtubeOfficialUrl(
        videoId,
        snapshot.broadcastKind === 'premiere' ? 'premiere' : 'live',
      );
    }
  }
  if (status === 'offline' && snapshot.vodUrl) return snapshot.vodUrl;
  return channelUrl;
}

function streamThumbnail(snapshot: SocialStreamSnapshot): string | undefined {
  return snapshot.thumbnailUrl ?? snapshot.vodThumbnailUrl ?? snapshot.offlineBannerUrl;
}

export function buildStreamAlertPayload(options: {
  platform: NotifyPlatform;
  target: string;
  status: StreamAlertStatus;
  snapshot: SocialStreamSnapshot;
  settings?: SocialStreamSettings | null;
  /**
   * When true (sendAlert path): YouTube/Twitch put the official URL in content
   * so Discord unfurls a native embed (no koutube/fxtwitch). Kick keeps the
   * custom embed because Kick links do not embed well.
   */
  nativeLinkInContent?: boolean;
}) {
  const { platform, target, status, snapshot, settings, nativeLinkInContent } = options;
  const login = snapshot.login ?? target;
  const channelUrl = streamProfileUrl(platform, login);
  const vars = templateVarsFromSnapshot(platform, target, snapshot);
  const isLive = status === 'online';

  const defaultLive = '{{name}} is now live!';
  const defaultOffline = '{{name}} is now offline.';

  const liveTemplate = settings?.liveMessage?.trim() || defaultLive;
  const offlineTemplate = settings?.offlineMessage?.trim() || defaultOffline;
  const messageText = applyStreamTemplate(isLive ? liveTemplate : offlineTemplate, vars);

  let roleMention = '';
  if (isLive && settings?.pingRoleId) {
    roleMention = `<@&${settings.pingRoleId}> `;
  }

  const platformLabel =
    platform === 'twitch' ? 'Twitch' : platform === 'youtube' ? 'YouTube' : 'Kick';
  const displayName = snapshot.displayName ?? login;
  const color = isLive ? platformColors[platform] : OFFLINE_COLOR;
  const watchUrl = resolveWatchUrl(platform, channelUrl, status, snapshot);
  const embedUrl = !isLive && snapshot.vodUrl ? snapshot.vodUrl : watchUrl;
  const isPremiere = snapshot.broadcastKind === 'premiere';

  const officialUrl = nativeLinkInContent
    ? streamOfficialContentUrl(platform, target, snapshot, status)
    : null;
  const useNativeUnfurl = Boolean(officialUrl && (platform === 'youtube' || platform === 'twitch'));

  const baseContent = `${roleMention}${messageText}`.trim();
  const content = officialUrl
    ? `${baseContent}\n${officialUrl}`.trim()
    : baseContent;

  const row = new ActionRowBuilder<ButtonBuilder>();
  const watchLabel =
    platform === 'twitch'
      ? 'Watch on Twitch'
      : platform === 'youtube'
        ? 'Watch on YouTube'
        : 'Watch on Kick';

  row.addComponents(
    new ButtonBuilder().setLabel(watchLabel).setStyle(ButtonStyle.Link).setURL(watchUrl),
  );

  if (!isLive && snapshot.vodUrl && snapshot.vodUrl !== watchUrl) {
    row.addComponents(
      new ButtonBuilder()
        .setLabel(platform === 'twitch' ? 'Watch VOD' : platform === 'youtube' ? 'Watch VOD' : 'Watch Replay')
        .setStyle(ButtonStyle.Link)
        .setURL(snapshot.vodUrl),
    );
  }

  // YouTube / Twitch: let Discord unfurl the official link (no bot embed).
  if (useNativeUnfurl) {
    return {
      content,
      components: [row],
      allowedMentions: settings?.pingRoleId ? { roles: [settings.pingRoleId] } : { parse: [] },
    };
  }

  const embed = new EmbedBuilder()
    .setURL(embedUrl)
    .setColor(color)
    .setTitle(snapshot.title || `${displayName} is ${isLive ? (isPremiere ? 'premiering' : 'live') : 'offline'}!`)
    .setDescription(
      isLive
        ? isPremiere
          ? `🎬 **${displayName}** premiere has started on ${platformLabel}!`
          : `🔴 **${displayName}** is live on ${platformLabel}!`
        : `⚫ **${displayName}** is no longer live on ${platformLabel}.`,
    )
    .setAuthor({
      name: displayName,
      url: channelUrl,
      iconURL: snapshot.profileImageUrl,
    });

  if (snapshot.game) {
    embed.addFields({
      name: platform === 'twitch' ? 'Game' : 'Category',
      value: snapshot.game,
      inline: true,
    });
  }

  embed.addFields({
    name: 'Status',
    value: isLive ? '🟢 Online' : '⚫ Last online',
    inline: true,
  });

  if (!isLive && snapshot.vodDuration) {
    embed.addFields({
      name: 'Duration',
      value: snapshot.vodDuration,
      inline: true,
    });
  }

  if (snapshot.viewerCount != null && isLive) {
    embed.addFields({
      name: 'Viewers',
      value: String(snapshot.viewerCount),
      inline: true,
    });
  }

  const thumb = streamThumbnail(snapshot);
  if (thumb) {
    const imageUrl = isLive ? `${thumb.split('?')[0]}?t=${Date.now()}` : thumb;
    embed.setImage(imageUrl);
  }

  if (snapshot.startedAt && isLive) {
    embed.setTimestamp(new Date(snapshot.startedAt));
  }

  return {
    content,
    embeds: [embed],
    components: [row],
    allowedMentions: settings?.pingRoleId ? { roles: [settings.pingRoleId] } : { parse: [] },
  };
}
