import { socialNotifyConfig } from '@/social/embed/config';
import { fetchJson, fetchText, normalizeTarget } from '@/social/notify/fetchers/http';
import type { FetchResult, NotifyContent } from '@/social/notify/types';

type SyndicationTweet = {
  id_str?: string;
  text?: string;
  user?: { name?: string; screen_name?: string; profile_image_url_https?: string };
  entities?: { media?: { media_url_https?: string }[] };
};

async function fetchXViaApi(target: string): Promise<FetchResult> {
  const token = socialNotifyConfig.xBearerToken;
  const auth = { Authorization: `Bearer ${token}` };

  const userRes = await fetchJson<{ data?: { id: string; name?: string } }>(
    `https://api.twitter.com/2/users/by/username/${encodeURIComponent(target)}`,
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

  const contents: NotifyContent[] = [
    {
      kind: 'tweet',
      platform: 'x',
      target,
      contentId: tweet.id,
      title: `@${target} posted`,
      description: tweet.text,
      originalUrl: `https://x.com/${target}/status/${tweet.id}`,
      authorName: userRes.data?.name ?? `@${target}`,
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

  const contents: NotifyContent[] = [
    {
      kind: 'tweet',
      platform: 'x',
      target,
      contentId: tweet.id_str,
      title: `@${target} posted`,
      description: tweet.text,
      originalUrl: `https://x.com/${target}/status/${tweet.id_str}`,
      thumbnailUrl: tweet.entities?.media?.[0]?.media_url_https,
      authorName: tweet.user?.name ?? `@${target}`,
      authorIconUrl: tweet.user?.profile_image_url_https,
    },
  ];

  return { contents, live: false };
}

export function normalizeXTarget(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/(?:twitter|x)\.com\/([\w]+)/i)?.[1];
  if (fromUrl && fromUrl.toLowerCase() !== 'i') return normalizeTarget(fromUrl);
  return normalizeTarget(trimmed);
}
