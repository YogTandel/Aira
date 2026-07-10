import { socialNotifyConfig } from '@/social/embed/config';
import type { NotifyPlatform } from '@/social/notify/db';
import { fetchJson, fetchText } from '@/social/notify/fetchers/http';
import { getTwitchToken } from '@/social/notify/fetchers/twitchAuth';
import { unescapeJsonString } from '@/social/notify/format';
import { fetchYoutubeChannelInfo } from '@/social/notify/youtube/fetchChannelState';
import { resolveYoutubeChannelId } from '@/social/notify/youtube/resolveChannel';

export type SubscriptionMeta = {
  target: string;
  platformId?: string;
  displayName: string;
  avatarUrl?: string;
};

async function resolveYoutubeMeta(target: string): Promise<SubscriptionMeta> {
  const channelId = await resolveYoutubeChannelId(target);
  if (!channelId) throw new Error('Could not resolve YouTube channel');

  const info = await fetchYoutubeChannelInfo(channelId);
  return {
    platformId: info.id,
    target: info.customUrl?.toLowerCase() ?? info.id,
    displayName: info.name,
    avatarUrl: info.iconUrl,
  };
}

async function resolveTwitchMeta(login: string): Promise<SubscriptionMeta> {
  const userLogin = login.trim().toLowerCase();
  const token = await getTwitchToken();
  const data = await fetchJson<{
    data?: {
      id: string;
      login: string;
      display_name: string;
      profile_image_url?: string;
    }[];
  }>(`https://api.twitch.tv/helix/users?login=${encodeURIComponent(userLogin)}`, {
    headers: {
      'Client-Id': socialNotifyConfig.twitchClientId,
      Authorization: `Bearer ${token}`,
    },
  });

  const user = data.data?.[0];
  if (!user) throw new Error('Twitch channel not found');

  return {
    platformId: user.id,
    target: user.login,
    displayName: user.display_name,
    avatarUrl: user.profile_image_url,
  };
}

async function resolveKickMeta(slug: string): Promise<SubscriptionMeta> {
  const key = slug.trim().toLowerCase();
  const data = await fetchJson<{
    slug?: string;
    user_id?: number;
    user?: { id?: number; username?: string; profile_pic?: string };
  }>(`https://kick.com/api/v2/channels/${encodeURIComponent(key)}`);

  const channelSlug = data.slug ?? key;
  const platformId = String(data.user_id ?? data.user?.id ?? '');
  if (!platformId) throw new Error('Kick channel not found');

  return {
    platformId,
    target: channelSlug,
    displayName: data.user?.username ?? channelSlug,
    avatarUrl: data.user?.profile_pic,
  };
}

async function resolveXMeta(username: string): Promise<SubscriptionMeta> {
  const key = username.trim().toLowerCase();
  const data = await fetchJson<{
    data?: { id: string; username: string; name: string; profile_image_url?: string };
  }>(
    `https://api.twitter.com/2/users/by/username/${encodeURIComponent(key)}?user.fields=profile_image_url`,
    { headers: { Authorization: `Bearer ${socialNotifyConfig.xBearerToken}` } },
  );

  if (!data.data) throw new Error('X account not found');

  return {
    platformId: data.data.id,
    target: data.data.username,
    displayName: data.data.name,
    avatarUrl: data.data.profile_image_url,
  };
}

async function resolveInstagramMeta(username: string): Promise<SubscriptionMeta> {
  const key = username.trim().toLowerCase();
  const profileUrl = `https://www.instagram.com/${encodeURIComponent(key)}/`;
  const fetchUrl = socialNotifyConfig.instagramProxyUrl
    ? `${socialNotifyConfig.instagramProxyUrl.replace(/\/$/, '')}/${encodeURIComponent(key)}`
    : profileUrl;

  const html = await fetchText(fetchUrl, {
    headers: { Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9' },
  });

  const fullName = html.match(/"full_name":"([^"]*)"/)?.[1];
  const profilePic =
    html.match(/"profile_pic_url_hd":"([^"]+)"/)?.[1] ??
    html.match(/"profile_pic_url":"([^"]+)"/)?.[1];

  return {
    target: key,
    displayName: fullName ? unescapeJsonString(fullName) : `@${key}`,
    avatarUrl: profilePic ? unescapeJsonString(profilePic) : undefined,
  };
}

export async function resolveSubscriptionMeta(
  platform: NotifyPlatform,
  target: string,
): Promise<SubscriptionMeta> {
  switch (platform) {
    case 'youtube':
      return resolveYoutubeMeta(target);
    case 'twitch':
      return resolveTwitchMeta(target);
    case 'kick':
      return resolveKickMeta(target);
    case 'x':
      return resolveXMeta(target);
    case 'instagram':
      return resolveInstagramMeta(target);
    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}
