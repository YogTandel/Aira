import { socialNotifyConfig } from '@/social/embed/config';
import type { NotifyPlatform } from '@/social/notify/db';
import { fetchJson, fetchText } from '@/social/notify/fetchers/http';
import { getTwitchToken } from '@/social/notify/fetchers/twitchAuth';
import { unescapeJsonString } from '@/social/notify/format';

export type CreatorProfile = {
  name: string;
  iconUrl?: string;
  subtitle?: string;
};

const FALLBACK_ICON = 'https://cdn.discordapp.com/embed/avatars/0.png';

function fallbackProfile(target: string): CreatorProfile {
  const isYoutubeId = /^UC[\w-]{22}$/i.test(target);
  return {
    name: isYoutubeId ? `YouTube channel` : `@${target}`,
    iconUrl: FALLBACK_ICON,
    subtitle: isYoutubeId ? target : undefined,
  };
}

async function resolveYoutubeProfiles(targets: string[]): Promise<Map<string, CreatorProfile>> {
  const map = new Map<string, CreatorProfile>();
  const ids = targets.filter((t) => /^UC[\w-]{22}$/i.test(t));
  if (!ids.length || !socialNotifyConfig.youtubeApiKey) {
    for (const target of targets) map.set(target.toLowerCase(), fallbackProfile(target));
    return map;
  }

  try {
    const data = await fetchJson<{
      items?: {
        id: string;
        snippet?: {
          title?: string;
          customUrl?: string;
          thumbnails?: { default?: { url?: string } };
        };
      }[];
    }>(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${ids.join(',')}&key=${socialNotifyConfig.youtubeApiKey}`,
    );

    for (const item of data.items ?? []) {
      const handle = item.snippet?.customUrl?.replace(/^@/, '');
      map.set(item.id.toLowerCase(), {
        name: item.snippet?.title ?? item.id,
        iconUrl: item.snippet?.thumbnails?.default?.url ?? FALLBACK_ICON,
        subtitle: handle ? `@${handle}` : undefined,
      });
    }
  } catch {
    // fall through to defaults
  }

  for (const target of targets) {
    const key = target.toLowerCase();
    if (!map.has(key)) map.set(key, fallbackProfile(target));
  }

  return map;
}

async function resolveTwitchProfiles(targets: string[]): Promise<Map<string, CreatorProfile>> {
  const map = new Map<string, CreatorProfile>();
  if (!targets.length) return map;

  if (!socialNotifyConfig.twitchClientId || !socialNotifyConfig.twitchClientSecret) {
    for (const target of targets) map.set(target.toLowerCase(), fallbackProfile(target));
    return map;
  }

  try {
    const token = await getTwitchToken();
    const query = targets.map((t) => `login=${encodeURIComponent(t)}`).join('&');
    const data = await fetchJson<{
      data?: {
        login: string;
        display_name: string;
        profile_image_url: string;
      }[];
    }>(`https://api.twitch.tv/helix/users?${query}`, {
      headers: {
        'Client-Id': socialNotifyConfig.twitchClientId,
        Authorization: `Bearer ${token}`,
      },
    });

    for (const user of data.data ?? []) {
      map.set(user.login.toLowerCase(), {
        name: user.display_name,
        iconUrl: user.profile_image_url || FALLBACK_ICON,
        subtitle: `@${user.login}`,
      });
    }
  } catch {
    // fall through
  }

  for (const target of targets) {
    const key = target.toLowerCase();
    if (!map.has(key)) map.set(key, fallbackProfile(target));
  }

  return map;
}

async function resolveKickProfiles(targets: string[]): Promise<Map<string, CreatorProfile>> {
  const map = new Map<string, CreatorProfile>();

  await Promise.all(
    targets.map(async (target) => {
      const key = target.toLowerCase();
      try {
        const data = await fetchJson<{
          slug?: string;
          user?: { username?: string; profile_pic?: string };
        }>(`https://kick.com/api/v2/channels/${encodeURIComponent(key)}`);

        map.set(key, {
          name: data.user?.username ?? data.slug ?? target,
          iconUrl: data.user?.profile_pic ?? FALLBACK_ICON,
          subtitle: `@${data.slug ?? target}`,
        });
      } catch {
        map.set(key, fallbackProfile(target));
      }
    }),
  );

  return map;
}

async function resolveXProfiles(targets: string[]): Promise<Map<string, CreatorProfile>> {
  const map = new Map<string, CreatorProfile>();

  if (!socialNotifyConfig.xBearerToken) {
    for (const target of targets) map.set(target.toLowerCase(), fallbackProfile(target));
    return map;
  }

  await Promise.all(
    targets.map(async (target) => {
      const key = target.toLowerCase();
      try {
        const data = await fetchJson<{
          data?: { username: string; name: string; profile_image_url?: string };
        }>(`https://api.twitter.com/2/users/by/username/${encodeURIComponent(key)}?user.fields=profile_image_url`, {
          headers: { Authorization: `Bearer ${socialNotifyConfig.xBearerToken}` },
        });

        if (data.data) {
          map.set(key, {
            name: data.data.name,
            iconUrl: data.data.profile_image_url ?? FALLBACK_ICON,
            subtitle: `@${data.data.username}`,
          });
          return;
        }
      } catch {
        // fall through
      }
      map.set(key, fallbackProfile(target));
    }),
  );

  return map;
}

async function resolveInstagramProfilesFromWeb(
  targets: string[],
): Promise<Map<string, CreatorProfile>> {
  const map = new Map<string, CreatorProfile>();

  await Promise.all(
    targets.map(async (target) => {
      const key = target.toLowerCase();
      try {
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

        map.set(key, {
          name: fullName ? unescapeJsonString(fullName) : `@${key}`,
          iconUrl: profilePic ? unescapeJsonString(profilePic) : FALLBACK_ICON,
          subtitle: `@${key}`,
        });
      } catch {
        map.set(key, {
          name: `@${key}`,
          iconUrl: FALLBACK_ICON,
          subtitle: 'Instagram',
        });
      }
    }),
  );

  return map;
}

export async function resolveCreatorProfiles(
  platform: NotifyPlatform,
  targets: string[],
): Promise<Map<string, CreatorProfile>> {
  const unique = [...new Set(targets.map((t) => t.toLowerCase()))];
  if (!unique.length) return new Map();

  switch (platform) {
    case 'youtube':
      return resolveYoutubeProfiles(unique);
    case 'twitch':
      return resolveTwitchProfiles(unique);
    case 'kick':
      return resolveKickProfiles(unique);
    case 'x':
      return resolveXProfiles(unique);
    case 'instagram':
      return resolveInstagramProfilesFromWeb(unique);
    default:
      return new Map(unique.map((t) => [t, fallbackProfile(t)]));
  }
}

export function getCreatorProfile(
  profiles: Map<string, CreatorProfile>,
  target: string,
): CreatorProfile {
  return profiles.get(target.toLowerCase()) ?? fallbackProfile(target);
}
