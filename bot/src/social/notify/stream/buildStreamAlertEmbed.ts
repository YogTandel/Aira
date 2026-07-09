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
  streamProfileUrl,
  templateVarsFromSnapshot,
} from '@/social/notify/stream/messageTemplate';

const OFFLINE_COLOR = 0x747f8d;

export type StreamAlertStatus = 'online' | 'offline';

export function buildStreamAlertPayload(options: {
  platform: NotifyPlatform;
  target: string;
  status: StreamAlertStatus;
  snapshot: SocialStreamSnapshot;
  settings?: SocialStreamSettings | null;
}) {
  const { platform, target, status, snapshot, settings } = options;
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
  const watchUrl =
    isLive && platform === 'youtube' && snapshot.vodUrl ? snapshot.vodUrl : channelUrl;
  const embedUrl = !isLive && snapshot.vodUrl ? snapshot.vodUrl : watchUrl;
  const isPremiere = snapshot.broadcastKind === 'premiere';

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

  const thumb =
    snapshot.thumbnailUrl ??
    (isLive ? undefined : snapshot.vodThumbnailUrl ?? snapshot.offlineBannerUrl);
  if (thumb) {
    const imageUrl = isLive ? `${thumb.split('?')[0]}?t=${Date.now()}` : thumb;
    embed.setImage(imageUrl);
  }

  if (snapshot.startedAt && isLive) {
    embed.setTimestamp(new Date(snapshot.startedAt));
  }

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

  if (!isLive && snapshot.vodUrl) {
    row.addComponents(
      new ButtonBuilder()
        .setLabel(platform === 'twitch' ? 'Watch VOD' : platform === 'youtube' ? 'Watch VOD' : 'Watch Replay')
        .setStyle(ButtonStyle.Link)
        .setURL(snapshot.vodUrl),
    );
  }

  return {
    content: `${roleMention}${messageText}`.trim(),
    embeds: [embed],
    components: [row],
    allowedMentions: settings?.pingRoleId ? { roles: [settings.pingRoleId] } : { parse: [] },
  };
}
