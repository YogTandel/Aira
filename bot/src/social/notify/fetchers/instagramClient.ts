import { socialNotifyConfig } from '@/social/embed/config';
import {
  decodeShortcodeToTimestampMs,
  pickNewestByShortcode,
} from '@/social/notify/fetchers/instagramShortcode';
import { pickNewestMirrorPost } from '@/social/notify/fetchers/instagramMirrorPosts';
import {
  fetchViaImginnMirrors,
  fetchViaOgInstagramProfile,
} from '@/social/notify/fetchers/instagramAltFrontends';
import {
  buildInstagramFetchHeaders,
  fetchText,
  getSocialHttpProxy,
  normalizeTarget,
  socialFetch,
} from '@/social/notify/fetchers/http';
import { formatInstagramFetchError } from '@/social/notify/fetchers/instagramDiagnostics';
import { unescapeJsonString } from '@/social/notify/format';
import type { InstagramProfileSnapshot } from '@/social/notify/fetchers/instagramTypes';

export type { InstagramProfileSnapshot } from '@/social/notify/fetchers/instagramTypes';

/** Public Instagram web app id used by browser web_profile_info. */
const IG_WEB_APP_ID = '936619743392459';
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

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

  const mirrorPost = pickNewestMirrorPost(html);
  let shortcode = mirrorPost?.shortcode;
  let isReel = mirrorPost?.isReel;
  let rawCaption = mirrorPost?.caption;
  let thumb = mirrorPost?.thumbUrl;

  if (!shortcode) {
    const fromJson: Array<{ shortcode: string; timestampMs: number }> = [];
    for (const match of html.matchAll(/"shortcode":"([A-Za-z0-9_-]+)"/g)) {
      const code = match[1];
      const timestampMs = decodeShortcodeToTimestampMs(code);
      if (timestampMs != null) fromJson.push({ shortcode: code, timestampMs });
    }
    const newest = pickNewestByShortcode(fromJson);
    shortcode = newest?.shortcode;
    isReel = /instagram\.com\/reel\//.test(html) || html.includes('"is_video":true');
    rawCaption =
      html.match(/"edge_media_to_caption"[^}]*"text":"([^"]*)"/)?.[1] ??
      html.match(/property="og:description" content="([^"]+)"/)?.[1];
    thumb =
      html.match(/"display_url":"([^"]+)"/)?.[1]?.replace(/\\u0026/g, '&') ??
      html.match(/property="og:image" content="([^"]+)"/)?.[1];
  }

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

  type ScoredNode = {
    node: Record<string, unknown>;
    timestampMs: number;
    shortcode: string;
  };

  const scored: ScoredNode[] = [];
  for (const edge of edges) {
    const node = edge.node;
    if (!node || typeof node.shortcode !== 'string') continue;
    const takenAt =
      typeof node.taken_at_timestamp === 'number' ? node.taken_at_timestamp * 1000 : null;
    const fromShortcode = decodeShortcodeToTimestampMs(node.shortcode);
    const timestampMs = takenAt ?? fromShortcode ?? 0;
    if (!timestampMs) continue;
    scored.push({ node, timestampMs, shortcode: node.shortcode });
  }

  const newest = pickNewestByShortcode(scored);
  const node = newest?.node;
  const shortcode = newest?.shortcode;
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

async function fetchViaConfiguredProxy(username: string): Promise<InstagramProfileSnapshot | null> {
  const url = profileProxyUrl(username);
  if (!url) return null;

  const res = await socialFetch(url, {
    headers: buildInstagramFetchHeaders({ Accept: 'application/json' }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) detail = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(`Instagram sidecar ${detail}`);
  }

  const json = (await res.json()) as Record<string, unknown>;
  return parseProfileFromJson(username, json);
}

async function fetchViaWebProfileInfo(
  username: string,
  opts?: { anonymous?: boolean },
): Promise<InstagramProfileSnapshot | null> {
  const url = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`;
  const anonymous = opts?.anonymous === true;
  const res = await socialFetch(url, {
    headers: {
      'User-Agent': BROWSER_UA,
      'Accept-Language': 'en-US,en;q=0.9',
      Accept: '*/*',
      'X-IG-App-ID': IG_WEB_APP_ID,
      'X-Requested-With': 'XMLHttpRequest',
      Referer: `https://www.instagram.com/${encodeURIComponent(username)}/`,
    },
    useSocialProxy: true,
    useInstagramSession: !anonymous,
  });

  if (!res.ok) {
    throw new Error(`Instagram web_profile_info HTTP ${res.status}`);
  }

  const json = await res.json();
  return parseProfileFromWebApi(username, json);
}

async function fetchViaDirectHtml(
  username: string,
  opts?: { anonymous?: boolean },
): Promise<InstagramProfileSnapshot | null> {
  const anonymous = opts?.anonymous === true;
  const url = `https://www.instagram.com/${encodeURIComponent(username)}/`;
  const html = await fetchText(url, {
    headers: {
      Accept: 'text/html,application/xhtml+xml',
    },
    useSocialProxy: true,
    useInstagramSession: !anonymous,
  });
  return parseProfileFromHtml(username, html);
}

const fetchViaWebProfileInfoAnonymous = (username: string) =>
  fetchViaWebProfileInfo(username, { anonymous: true });
const fetchViaDirectHtmlAnonymous = (username: string) =>
  fetchViaDirectHtml(username, { anonymous: true });

/** Prefer the chronologically newest shortcode across mirror/sidecar sources. */
function pickFreshestProfile(
  candidates: InstagramProfileSnapshot[],
): InstagramProfileSnapshot | null {
  const withPosts = candidates.filter((c) => c.latestShortcode);
  if (!withPosts.length) return candidates[0] ?? null;

  let best = withPosts[0]!;
  let bestTs = decodeShortcodeToTimestampMs(best.latestShortcode!) ?? 0;

  for (let i = 1; i < withPosts.length; i++) {
    const cur = withPosts[i]!;
    const ts = decodeShortcodeToTimestampMs(cur.latestShortcode!) ?? 0;
    if (ts > bestTs) {
      best = cur;
      bestTs = ts;
    }
  }

  // Prefer identity fields from any candidate that has them, keeping the newest post.
  const withAvatar = candidates.find((c) => c.avatarUrl);
  const withName = candidates.find(
    (c) => c.displayName && !c.displayName.startsWith('@'),
  );
  return {
    ...best,
    displayName: withName?.displayName ?? best.displayName,
    avatarUrl: withAvatar?.avatarUrl ?? best.avatarUrl,
    bio: candidates.find((c) => c.bio)?.bio ?? best.bio,
  };
}

/**
 * Resolve a public Instagram profile + latest post snapshot.
 * Queries sidecar / oginstagram / imginn (and Meta when session is set) in parallel
 * where possible, then picks the chronologically newest shortcode — so a stale
 * sidecar can't hide a post that another mirror already sees.
 */
export async function fetchInstagramProfile(
  username: string,
): Promise<InstagramProfileSnapshot> {
  const target = normalizeTarget(username);
  if (!target || !/^[\w.]{1,30}$/.test(target)) {
    throw new Error('Invalid Instagram username');
  }

  const errors: string[] = [];
  const candidates: InstagramProfileSnapshot[] = [];

  const trySource = async (label: string, run: () => Promise<InstagramProfileSnapshot | null>) => {
    try {
      const profile = await run();
      if (profile) candidates.push(profile);
      else errors.push(`${label} returned empty profile`);
    } catch (err) {
      errors.push(`${label}: ${(err as Error).message}`);
    }
  };

  // Sessionless sources in parallel: mirrors + sidecar + anonymous Meta via WARP.
  // Never use INSTAGRAM_SESSION_ID unless INSTAGRAM_ALLOW_SESSION=true (ban risk).
  const mirrorJobs: Array<Promise<void>> = [
    trySource('oginstagram', () => fetchViaOgInstagramProfile(target)),
    trySource('imginn', () => fetchViaImginnMirrors(target)),
  ];

  if (socialNotifyConfig.instagramProxyUrl) {
    mirrorJobs.push(trySource('sidecar', () => fetchViaConfiguredProxy(target)));
  }

  const useSession =
    socialNotifyConfig.instagramAllowSession && Boolean(socialNotifyConfig.instagramSessionId);
  const canTryAnonymousMeta = Boolean(getSocialHttpProxy());

  // Run anon Meta alongside mirrors when WARP/proxy is up — waiting until mirrors
  // fail left us with empty cycles when mirrors returned profile-only (no shortcode).
  if (canTryAnonymousMeta && !useSession) {
    mirrorJobs.push(
      trySource('web_profile_info (anon)', () => fetchViaWebProfileInfoAnonymous(target)),
    );
    mirrorJobs.push(trySource('direct HTML (anon)', () => fetchViaDirectHtmlAnonymous(target)));
  }

  await Promise.all(mirrorJobs);

  let hasFreshPost = candidates.some((c) => c.latestShortcode);

  // Session path only when explicitly opted in (discouraged).
  if (!hasFreshPost && useSession) {
    await Promise.all([
      trySource('web_profile_info', () => fetchViaWebProfileInfo(target)),
      trySource('direct HTML', () => fetchViaDirectHtml(target)),
    ]);
    hasFreshPost = candidates.some((c) => c.latestShortcode);
  }

  const best = pickFreshestProfile(candidates);
  if (best?.latestShortcode) return best;
  if (best) return best;

  throw new Error(
    formatInstagramFetchError(
      `Could not load Instagram profile @${target}.${errors.length ? ` (${errors.join('; ')})` : ''}`,
    ),
  );
}
