import { socialNotifyConfig } from '@/social/embed/config';

const BOT_UA =
  'Mozilla/5.0 (compatible; AiraBot/1.0; +https://github.com/YogTandel/Aira)';

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export type SocialFetchInit = RequestInit & {
  /** Route through SOCIAL_HTTP_PROXY / WARP HTTP bridge when configured. */
  useSocialProxy?: boolean;
  /** Attach Instagram session cookie when configured. */
  useInstagramSession?: boolean;
  /** Override default bot User-Agent. */
  userAgent?: string;
};

function buildSocialProxyUrl(): string | undefined {
  const dedicated = socialNotifyConfig.socialHttpProxy;
  if (dedicated) return dedicated;

  const host = process.env.LAVALINK_HTTP_PROXY_HOST?.trim();
  const port = Number(process.env.LAVALINK_HTTP_PROXY_PORT || 0);
  if (host && port > 0) {
    const user = process.env.LAVALINK_HTTP_PROXY_USER?.trim();
    const pass = process.env.LAVALINK_HTTP_PROXY_PASSWORD?.trim();
    if (user) {
      return `http://${encodeURIComponent(user)}:${encodeURIComponent(pass || '')}@${host}:${port}`;
    }
    return `http://${host}:${port}`;
  }

  return undefined;
}

export function getSocialHttpProxy(): string | undefined {
  return buildSocialProxyUrl();
}

export function buildInstagramFetchHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': BROWSER_UA,
    'Accept-Language': 'en-US,en;q=0.9',
    ...extra,
  };
  // Session cookies risk account bans — only attach when explicitly opted in.
  if (
    socialNotifyConfig.instagramAllowSession &&
    socialNotifyConfig.instagramSessionId
  ) {
    headers.Cookie = `sessionid=${socialNotifyConfig.instagramSessionId}; ig_nrcb=1`;
  }
  return headers;
}

export async function socialFetch(url: string, init: SocialFetchInit = {}): Promise<Response> {
  const { useSocialProxy, useInstagramSession, userAgent, headers, ...rest } = init;
  const proxy = useSocialProxy ? getSocialHttpProxy() : undefined;
  const igHeaders =
    useInstagramSession !== false &&
    socialNotifyConfig.instagramAllowSession &&
    socialNotifyConfig.instagramSessionId
      ? buildInstagramFetchHeaders()
      : {
          'User-Agent': BROWSER_UA,
          'Accept-Language': 'en-US,en;q=0.9',
        };

  return fetch(url, {
    ...rest,
    ...(proxy ? { proxy } : {}),
    headers: {
      'User-Agent': userAgent || (useInstagramSession !== false ? BROWSER_UA : BOT_UA),
      Accept: 'application/json, application/xml, text/xml, text/html, */*',
      ...igHeaders,
      ...(headers ?? {}),
    },
    signal: rest.signal ?? AbortSignal.timeout(15_000),
  } as RequestInit);
}

export async function fetchText(url: string, init?: SocialFetchInit): Promise<string> {
  const res = await socialFetch(url, init);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

export async function fetchJson<T>(url: string, init?: SocialFetchInit): Promise<T> {
  const res = await socialFetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json() as Promise<T>;
}

export function normalizeTarget(input: string): string {
  return input.trim().replace(/^@/, '').toLowerCase();
}

export function parseTargetFromUrl(
  input: string,
  hostPattern: RegExp,
): string | null {
  try {
    const url = input.includes('://') ? new URL(input) : new URL(`https://${input}`);
    if (!hostPattern.test(url.hostname)) return null;
    const segment = url.pathname.split('/').filter(Boolean)[0];
    return segment ? normalizeTarget(segment) : null;
  } catch {
    return null;
  }
}
