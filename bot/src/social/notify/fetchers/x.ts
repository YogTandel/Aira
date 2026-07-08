import { fetchJson, fetchText, normalizeTarget } from '@/social/notify/fetchers/http';
import { splitEmbedText } from '@/social/notify/format';
import type { FetchResult, NotifyContent } from '@/social/notify/types';
import { socialNotifyConfig } from '@/social/embed/config';
import type { CreatorSuggestion } from '@/social/notify/search/types';
import { truncateChoice } from '@/social/notify/search/types';

type SyndicationTweet = {
  id_str?: string;
  text?: string;
  user?: { name?: string; screen_name?: string; profile_image_url_https?: string };
  entities?: { media?: { media_url_https?: string }[] };
};

async function fetchXViaApi(target: string): Promise<FetchResult> {
  const token = socialNotifyConfig.xBearerToken;
  const auth = { Authorization: `Bearer ${token}` };

  const userRes = await fetchJson<{
    data?: { id: string; name?: string; profile_image_url?: string };
  }>(
    `https://api.twitter.com/2/users/by/username/${encodeURIComponent(target)}?user.fields=profile_image_url`,
    { headers: auth },
  );

  const userId = userRes.data?.id;
  if (!userId) return { contents: [], live: false };

  const tweetsRes = await fetchJson<{ data?: { id: string; text: string }[] }>(
    `https://api.twitter.com/2/users/${userId}/tweets?max_results=5&tweet.fields=created_at`,
    { headers: auth },
  );

  const tweet = tweetsRes.data?.[0];
  if (!tweet) return { contents: [], live: false };

  const displayName = userRes.data?.name ?? `@${target}`;
  const text = splitEmbedText(tweet.text);

  const contents: NotifyContent[] = [
    {
      kind: 'tweet',
      platform: 'x',
      target,
      contentId: tweet.id,
      title: text.title || `${displayName} posted`,
      description: text.description,
      originalUrl: `https://x.com/${target}/status/${tweet.id}`,
      authorName: displayName,
      authorIconUrl: userRes.data?.profile_image_url,
    },
  ];

  return { contents, live: false };
}

export async function fetchX(username: string): Promise<FetchResult> {
  const target = normalizeTarget(username);

  if (socialNotifyConfig.xBearerToken) {
    return fetchXViaApi(target);
  }

  const html = await fetchText(
    `https://syndication.twitter.com/srv/timeline-profile/screen-name/${encodeURIComponent(target)}`,
  );

  const match = html.match(/"tweet":(\{[\s\S]*?\})\s*,\s*"timeline"/);
  if (!match) return { contents: [], live: false };

  let tweet: SyndicationTweet;
  try {
    tweet = JSON.parse(match[1]) as SyndicationTweet;
  } catch {
    return { contents: [], live: false };
  }

  if (!tweet.id_str) return { contents: [], live: false };

  const displayName = tweet.user?.name ?? `@${target}`;
  const text = splitEmbedText(tweet.text ?? '');

  const contents: NotifyContent[] = [
    {
      kind: 'tweet',
      platform: 'x',
      target,
      contentId: tweet.id_str,
      title: text.title || `${displayName} posted`,
      description: text.description,
      originalUrl: `https://x.com/${target}/status/${tweet.id_str}`,
      thumbnailUrl: tweet.entities?.media?.[0]?.media_url_https,
      authorName: displayName,
      authorIconUrl: tweet.user?.profile_image_url_https,
    },
  ];

  return { contents, live: false };
}

export async function searchXUsers(query: string, limit = 25): Promise<CreatorSuggestion[]> {
  const target = normalizeTarget(query);
  if (target.length < 2) return [];

  if (socialNotifyConfig.xBearerToken) {
    try {
      const lookup = await fetchJson<{
        data?: { username: string; name: string };
      }>(`https://api.twitter.com/2/users/by/username/${encodeURIComponent(target)}`, {
        headers: { Authorization: `Bearer ${socialNotifyConfig.xBearerToken}` },
      });

      if (lookup.data?.username) {
        return [
          {
            name: truncateChoice(`${lookup.data.name} (@${lookup.data.username})`),
            value: lookup.data.username.slice(0, 100),
            subtitle: `@${lookup.data.username}`,
          },
        ];
      }
    } catch {
      // fall through to search
    }

    try {
      const data = await fetchJson<
        { screen_name: string; name: string; profile_image_url_https?: string }[]
      >(
        `https://api.twitter.com/1.1/users/search.json?q=${encodeURIComponent(target)}&count=${Math.min(limit, 20)}`,
        { headers: { Authorization: `Bearer ${socialNotifyConfig.xBearerToken}` } },
      );

      if (Array.isArray(data) && data.length) {
        return data.slice(0, limit).map((user) => ({
          name: truncateChoice(`${user.name} (@${user.screen_name})`),
          value: String(user.screen_name).slice(0, 100),
          iconUrl: user.profile_image_url_https,
          subtitle: `@${user.screen_name}`,
        }));
      }
    } catch {
      // fall through
    }
  }

  if (/^[\w]{2,15}$/.test(target)) {
    return [{ name: truncateChoice(`@${target}`), value: target }];
  }

  return [];
}

export function normalizeXTarget(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/(?:twitter|x)\.com\/([\w]+)/i)?.[1];
  if (fromUrl && fromUrl.toLowerCase() !== 'i') return normalizeTarget(fromUrl);
  return normalizeTarget(trimmed);
}
