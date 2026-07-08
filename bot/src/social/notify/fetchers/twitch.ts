import { socialNotifyConfig } from '@/social/embed/config';
import { fetchJson, normalizeTarget } from '@/social/notify/fetchers/http';
import type { FetchResult, NotifyContent } from '@/social/notify/types';
import type { CreatorSuggestion } from '@/social/notify/search/types';
import { truncateChoice } from '@/social/notify/search/types';

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getTwitchToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;

  if (!socialNotifyConfig.twitchClientId || !socialNotifyConfig.twitchClientSecret) {
    throw new Error('TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET are required');
  }

  const body = new URLSearchParams({
    client_id: socialNotifyConfig.twitchClientId,
    client_secret: socialNotifyConfig.twitchClientSecret,
    grant_type: 'client_credentials',
  });

  const data = await fetchJson<{ access_token: string; expires_in: number }>(
    'https://id.twitch.tv/oauth2/token',
    { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  );

  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60_000,
  };
  return cachedToken.value;
}

type TwitchStream = {
  id: string;
  user_name: string;
  user_login: string;
  title: string;
  thumbnail_url: string;
};

export async function fetchTwitch(login: string): Promise<FetchResult> {
  const userLogin = normalizeTarget(login);
  const token = await getTwitchToken();

  const data = await fetchJson<{ data: TwitchStream[] }>(
    `https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(userLogin)}`,
    {
      headers: {
        'Client-Id': socialNotifyConfig.twitchClientId,
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const stream = data.data?.[0];
  if (!stream) return { contents: [], live: false };

  const thumb = stream.thumbnail_url
    .replace('{width}', '1280')
    .replace('{height}', '720');

  const contents: NotifyContent[] = [
    {
      kind: 'live',
      platform: 'twitch',
      target: userLogin,
      contentId: stream.id,
      title: stream.title,
      originalUrl: `https://twitch.tv/${userLogin}`,
      thumbnailUrl: thumb,
      authorName: stream.user_name,
      isLive: true,
    },
  ];

  return { contents, live: true };
}

export async function searchTwitchChannels(
  query: string,
  limit = 25,
): Promise<CreatorSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  if (!socialNotifyConfig.twitchClientId || !socialNotifyConfig.twitchClientSecret) {
    return [];
  }

  const token = await getTwitchToken();
  const data = await fetchJson<{
    data?: {
      broadcaster_login: string;
      display_name: string;
      thumbnail_url?: string;
      is_live?: boolean;
    }[];
  }>(
    `https://api.twitch.tv/helix/search/channels?query=${encodeURIComponent(trimmed)}&first=${Math.min(limit, 25)}`,
    {
      headers: {
        'Client-Id': socialNotifyConfig.twitchClientId,
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return (data.data ?? []).map((channel) => ({
    name: truncateChoice(`${channel.display_name} (@${channel.broadcaster_login})`),
    value: channel.broadcaster_login.slice(0, 100),
    iconUrl: channel.thumbnail_url?.replace('{width}', '72').replace('{height}', '72'),
    subtitle: channel.is_live ? 'Live now' : `@${channel.broadcaster_login}`,
  }));
}

export function normalizeTwitchTarget(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/twitch\.tv\/([\w]+)/i)?.[1];
  return normalizeTarget(fromUrl ?? trimmed);
}
