import { socialEmbedConfig, socialNotifyConfig } from '@/social/embed/config';
import {
  buildInstagramFetchHeaders,
  fetchJson,
  fetchText,
  normalizeTarget,
  socialFetch,
} from '@/social/notify/fetchers/http';
import { formatInstagramFetchError } from '@/social/notify/fetchers/instagramDiagnostics';
import { unescapeJsonString } from '@/social/notify/format';
import { logger } from '@/utils/logger';

/** Public Instagram web app id used by browser GraphQL / web_profile_info. */
const IG_WEB_APP_ID = '936619743392459';

/** Legacy GraphQL query hash for profile + first post (may break; fallback only). */
const IG_PROFILE_QUERY_HASH = '2b0673e0dc4580674a88d165febb2a74';

export type InstagramProfileSnapshot = {
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  latestShortcode?: string;
  latestIsReel?: boolean;
  latestCaption?: string;
  latestThumbUrl?: string;
};

function lookLikeLoginWall(html: string): boolean {
  const lower = html.toLowerCase();
  return (
    lower.includes('login_and_signup_page') ||
    lower.includes('"force_login"') ||
    (lower.includes('create an account') && lower.includes('log in')) ||
    (lower.includes('/accounts/login') &&
      !lower.includes('"shortcode"') &&
      !lower.includes('"profile_pic_url"'))
  );
}

function profileProxyUrl(username: string): string | null {
  const base = socialNotifyConfig.instagramProxyUrl;
  if (!base) return null;
  return `${base.replace(/\/$/, '')}/${encodeURIComponent(username)}`;
}

function parseProfileFromJson(
  username: string,
  data: Record<string, unknown>,
): InstagramProfileSnapshot | null {
  const handle =
    typeof data.username === 'string' ? data.username.toLowerCase() : username;
  const shortcode =
    typeof data.latestShortcode === 'string' ? data.latestShortcode : undefined;

  if (!shortcode && !data.displayName && !data.avatarUrl) return null;

  return {
    username: handle,
    displayName:
      typeof data.displayName === 'string' && data.displayName.trim()
        ? data.displayName
        : `@${handle}`,
    avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : undefined,
    bio: typeof data.bio === 'string' ? data.bio : undefined,
    latestShortcode: shortcode,
    latestIsReel: typeof data.latestIsReel === 'boolean' ? data.latestIsReel : undefined,
    latestCaption: typeof data.latestCaption === 'string' ? data.latestCaption : undefined,
    latestThumbUrl: typeof data.latestThumbUrl === 'string' ? data.latestThumbUrl : undefined,
  };
}

function parseProfileFromHtml(username: string, html: string): InstagramProfileSnapshot | null {
  if (lookLikeLoginWall(html)) return null;

  const fullNameRaw = html.match(/"full_name":"([^"]*)"/)?.[1];
  const profilePic =
    html.match(/"profile_pic_url_hd":"([^"]+)"/)?.[1] ??
    html.match(/"profile_pic_url":"([^"]+)"/)?.[1] ??
    html.match(/property="og:image" content="([^"]+)"/)?.[1];

  const shortcode =
    html.match(/"shortcode":"([A-Za-z0-9_-]+)"/)?.[1] ??
    html.match(/instagram\.com\/(?:p|reel)\/([A-Za-z0-9_-]+)/)?.[1];

  const isReel = /instagram\.com\/reel\//.test(html) || html.includes('"is_video":true');

  const rawCaption =
    html.match(/"edge_media_to_caption"[^}]*"text":"([^"]*)"/)?.[1] ??
    html.match(/property="og:description" content="([^"]+)"/)?.[1];

  const thumb =
    html.match(/"display_url":"([^"]+)"/)?.[1]?.replace(/\\u0026/g, '&') ??
    html.match(/property="og:image" content="([^"]+)"/)?.[1];

  const hasIdentity = Boolean(fullNameRaw || profilePic || shortcode);
  if (!hasIdentity) return null;

  return {
    username,
    displayName: fullNameRaw ? unescapeJsonString(fullNameRaw) : `@${username}`,
    avatarUrl: profilePic ? unescapeJsonString(profilePic.replace(/\\u0026/g, '&')) : undefined,
    latestShortcode: shortcode,
    latestIsReel: shortcode ? isReel : undefined,
    latestCaption: rawCaption ? unescapeJsonString(rawCaption) : undefined,
    latestThumbUrl: thumb ? unescapeJsonString(thumb) : undefined,
  };
}

function parseProfileFromWebApi(username: string, data: unknown): InstagramProfileSnapshot | null {
  const user = (data as { data?: { user?: Record<string, unknown> } })?.data?.user;
  if (!user || typeof user !== 'object') return null;

  const handle =
    typeof user.username === 'string' ? user.username.toLowerCase() : username;

  const edges =
    (user.edge_owner_to_timeline_media as { edges?: Array<{ node?: Record<string, unknown> }> })
      ?.edges ?? [];
  const node = edges[0]?.node;
  const shortcode = typeof node?.shortcode === 'string' ? node.shortcode : undefined;
  const captionEdge = node?.edge_media_to_caption as
    | { edges?: Array<{ node?: { text?: string } }> }
    | undefined;
  const caption = captionEdge?.edges?.[0]?.node?.text;

  return {
    username: handle,
    displayName:
      typeof user.full_name === 'string' && user.full_name.trim()
        ? user.full_name
        : `@${handle}`,
    avatarUrl:
      (typeof user.profile_pic_url_hd === 'string' && user.profile_pic_url_hd) ||
      (typeof user.profile_pic_url === 'string' && user.profile_pic_url) ||
      undefined,
    bio: typeof user.biography === 'string' ? user.biography : undefined,
    latestShortcode: shortcode,
    latestIsReel: Boolean(node?.is_video),
    latestCaption: caption,
    latestThumbUrl: typeof node?.display_url === 'string' ? node.display_url : undefined,
  };
}

function parseProfileFromGraphQl(username: string, data: unknown): InstagramProfileSnapshot | null {
  const user = (data as { data?: { user?: Record<string, unknown> } })?.data?.user;
  if (!user || typeof user !== 'object') return null;
  return parseProfileFromWebApi(username, { data: { user } });
}

async function fetchViaConfiguredProxy(username: string): Promise<InstagramProfileSnapshot | null> {
  const url = profileProxyUrl(username);
  if (!url) return null;

  const res = await socialFetch(url, {
    headers: buildInstagramFetchHeaders({ Accept: 'application/json, text/html' }),
    signal: AbortSignal.timeout(45_000),
  });

  if (!res.ok) {
    throw new Error(`Instagram proxy HTTP ${res.status}`);
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('json')) {
    const json = (await res.json()) as Record<string, unknown>;
    return parseProfileFromJson(username, json);
  }

  const html = await res.text();
  return parseProfileFromHtml(username, html);
}

async function fetchViaWebProfileInfo(
  username: string,
): Promise<InstagramProfileSnapshot | null> {
  const url = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`;
  const res = await socialFetch(url, {
    headers: {
      ...buildInstagramFetchHeaders(),
      Accept: '*/*',
      'X-IG-App-ID': IG_WEB_APP_ID,
      'X-Requested-With': 'XMLHttpRequest',
      Referer: `https://www.instagram.com/${encodeURIComponent(username)}/`,
    },
    useSocialProxy: true,
    useInstagramSession: true,
  });

  if (!res.ok) {
    throw new Error(`Instagram web_profile_info HTTP ${res.status}`);
  }

  const json = await res.json();
  return parseProfileFromWebApi(username, json);
}

async function fetchViaGraphQl(username: string): Promise<InstagramProfileSnapshot | null> {
  const variables = encodeURIComponent(JSON.stringify({ username, first: 1 }));
  const url = `https://www.instagram.com/graphql/query/?query_hash=${IG_PROFILE_QUERY_HASH}&variables=${variables}`;
  const data = await fetchJson<unknown>(url, {
    headers: {
      ...buildInstagramFetchHeaders(),
      'X-IG-App-ID': IG_WEB_APP_ID,
      Referer: `https://www.instagram.com/${encodeURIComponent(username)}/`,
    },
    useSocialProxy: true,
    useInstagramSession: true,
  });
  return parseProfileFromGraphQl(username, data);
}

async function fetchViaDirectHtml(username: string): Promise<InstagramProfileSnapshot | null> {
  const url = `https://www.instagram.com/${encodeURIComponent(username)}/`;
  const html = await fetchText(url, {
    headers: buildInstagramFetchHeaders({
      Accept: 'text/html,application/xhtml+xml',
    }),
    useSocialProxy: true,
    useInstagramSession: true,
  });
  return parseProfileFromHtml(username, html);
}

async function fetchViaOgInstagram(username: string): Promise<InstagramProfileSnapshot | null> {
  const base = socialEmbedConfig.ogInstagramBaseUrl.replace(/\/$/, '');
  const url = `${base}/${encodeURIComponent(username)}`;
  const html = await fetchText(url, {
    headers: buildInstagramFetchHeaders({
      Accept: 'text/html,application/xhtml+xml',
    }),
    useSocialProxy: true,
  });
  return parseProfileFromHtml(username, html);
}

/**
 * Resolve a public Instagram profile + latest post snapshot.
 * INSTAGRAM_PROXY_URL → web_profile_info → GraphQL → direct HTML → OGInstagram.
 */
export async function fetchInstagramProfile(
  username: string,
): Promise<InstagramProfileSnapshot> {
  const target = normalizeTarget(username);
  if (!target || !/^[\w.]{1,30}$/.test(target)) {
    throw new Error('Invalid Instagram username');
  }

  const errors: string[] = [];

  if (socialNotifyConfig.instagramProxyUrl) {
    try {
      const fromProxy = await fetchViaConfiguredProxy(target);
      if (fromProxy) return fromProxy;
      errors.push('sidecar returned empty profile');
    } catch (err) {
      errors.push(`sidecar: ${(err as Error).message}`);
    }
  }

  try {
    const fromApi = await fetchViaWebProfileInfo(target);
    if (fromApi) return fromApi;
    errors.push('web_profile_info empty');
  } catch (err) {
    errors.push(`web_profile_info: ${(err as Error).message}`);
  }

  try {
    const fromGql = await fetchViaGraphQl(target);
    if (fromGql) return fromGql;
    errors.push('graphql empty');
  } catch (err) {
    errors.push(`graphql: ${(err as Error).message}`);
  }

  try {
    const fromHtml = await fetchViaDirectHtml(target);
    if (fromHtml) return fromHtml;
    errors.push('direct HTML login wall or empty');
  } catch (err) {
    errors.push(`direct HTML: ${(err as Error).message}`);
  }

  try {
    const fromOg = await fetchViaOgInstagram(target);
    if (fromOg) return fromOg;
    errors.push('oginstagram empty');
  } catch (err) {
    errors.push(`oginstagram: ${(err as Error).message}`);
  }

  logger.warn(`[Instagram] profile fetch failed for @${target}: ${errors.join(' | ')}`);
  throw new Error(formatInstagramFetchError(`Could not load Instagram profile @${target}.`));
}
