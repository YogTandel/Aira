import { createServer } from 'node:http';
import { ProxyAgent, fetch as undiciFetch } from 'undici';

const PORT = Number(process.env.PORT || 3930);
const PROXY = process.env.HTTP_PROXY || process.env.http_proxy || '';
const SESSION_ID = process.env.INSTAGRAM_SESSION_ID || '';
const ALLOW_SESSION = process.env.INSTAGRAM_ALLOW_SESSION === 'true';
const CSRF_TOKEN = process.env.INSTAGRAM_CSRF_TOKEN || '';
const TIMEOUT_MS = Number(process.env.SCRAPE_TIMEOUT_MS || 45_000);
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS || 300_000);
const IG_WEB_APP_ID = '936619743392459';
const OGINSTAGRAM_BASE = (process.env.OGINSTAGRAM_BASE_URL || 'https://oginstagram.com').replace(
  /\/$/,
  '',
);

/** Sessionless public-profile mirrors (no Meta login — session cookies risk bans). */
const IMGINN_MIRRORS = [
  'https://imginn.com',
  'https://imgsed.com',
  'https://www.pixwox.com',
  'https://anonigs.com',
];

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let browserPromise = null;
/** @type {ProxyAgent | null} */
let proxyAgent = null;
/** @type {Map<string, { at: number, profile: object }>} */
const cache = new Map();

function getProxyAgent() {
  if (!PROXY) return undefined;
  if (!proxyAgent) proxyAgent = new ProxyAgent(PROXY);
  return proxyAgent;
}

function cookieHeader() {
  if (!ALLOW_SESSION || !SESSION_ID) return {};
  const parts = [`sessionid=${SESSION_ID}`, 'ig_nrcb=1'];
  if (CSRF_TOKEN) parts.push(`csrftoken=${CSRF_TOKEN}`);
  return { Cookie: parts.join('; ') };
}

function instagramApiHeaders(username) {
  return {
    'User-Agent': BROWSER_UA,
    Accept: '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'X-IG-App-ID': IG_WEB_APP_ID,
    'X-Requested-With': 'XMLHttpRequest',
    Referer: `https://www.instagram.com/${encodeURIComponent(username)}/`,
    ...(CSRF_TOKEN ? { 'X-CSRFToken': CSRF_TOKEN } : {}),
    ...cookieHeader(),
  };
}

function decodeHtmlAttr(value) {
  if (!value) return undefined;
  return value.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
}

const SHORTCODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const INSTAGRAM_EPOCH_MS = 1314220021721;

function decodeShortcodeToTimestampMs(shortcode) {
  if (!/^[A-Za-z0-9_-]{5,30}$/.test(shortcode)) return null;
  let id = 0n;
  for (const char of shortcode) {
    const idx = SHORTCODE_ALPHABET.indexOf(char);
    if (idx < 0) return null;
    id = id * 64n + BigInt(idx);
  }
  const timestampMs = Number(id >> 23n) + INSTAGRAM_EPOCH_MS;
  if (!Number.isFinite(timestampMs) || timestampMs < INSTAGRAM_EPOCH_MS) return null;
  if (timestampMs > Date.now() + 86_400_000) return null;
  return timestampMs;
}

function pickNewestMirrorPost(html) {
  const byShortcode = new Map();

  for (const block of html.matchAll(/class="item"([\s\S]*?)(?=class="item"|$)/g)) {
    const chunk = block[1];
    const pathMatch = chunk.match(/href="\/(p|reel)\/([A-Za-z0-9_-]+)\/"/);
    if (!pathMatch) continue;
    const shortcode = pathMatch[2];
    const timestampMs = decodeShortcodeToTimestampMs(shortcode);
    if (timestampMs == null) continue;
    byShortcode.set(shortcode, {
      shortcode,
      isReel: pathMatch[1] === 'reel',
      caption: chunk.match(/<img alt="([^"]+)"/)?.[1],
      thumbUrl:
        chunk.match(/data-srcs="([^"]+)"/)?.[1]?.split(',')[0]?.trim() ??
        chunk.match(/data-src="([^"]+)"/)?.[1],
      timestampMs,
    });
  }

  if (byShortcode.size === 0) {
    for (const match of html.matchAll(/href="\/(p|reel)\/([A-Za-z0-9_-]+)\/"/g)) {
      const shortcode = match[2];
      if (byShortcode.has(shortcode)) continue;
      const timestampMs = decodeShortcodeToTimestampMs(shortcode);
      if (timestampMs == null) continue;
      byShortcode.set(shortcode, {
        shortcode,
        isReel: match[1] === 'reel',
        timestampMs,
      });
    }
  }

  const posts = [...byShortcode.values()];
  if (!posts.length) return null;
  return posts.reduce((best, cur) => (cur.timestampMs > best.timestampMs ? cur : best));
}

function parseProfileFromImginnHtml(username, html) {
  if (!html || html.length < 400) return null;
  if (/cf-challenge|just a moment/i.test(html) && !html.includes('/p/')) return null;

  const ogTitle = html.match(/property="og:title" content="([^"]+)"/)?.[1];
  const ogDesc = html.match(/property="og:description" content="([^"]+)"/)?.[1];
  const ogImage = html.match(/property="og:image" content="([^"]+)"/)?.[1];

  let displayName = `@${username}`;
  if (ogTitle) {
    const fromTitle = ogTitle.match(/^([^(]+)\(@/);
    if (fromTitle?.[1]?.trim()) displayName = fromTitle[1].trim();
  }

  let bio;
  if (ogDesc) {
    const bioMatch = ogDesc.match(/^(.+?)(?:\s+\d[\d.,]*[KMB]?\s+Followers)/i);
    bio = bioMatch?.[1]?.trim() || undefined;
  }

  const newest = pickNewestMirrorPost(html);
  if (!newest && !ogImage && displayName === `@${username}`) return null;

  return {
    username,
    displayName,
    avatarUrl: decodeHtmlAttr(ogImage),
    bio,
    latestShortcode: newest?.shortcode,
    latestIsReel: newest ? newest.isReel : undefined,
    latestCaption: decodeHtmlAttr(newest?.caption),
    latestThumbUrl: decodeHtmlAttr(newest?.thumbUrl),
  };
}

function parseProfileFromMetaHtml(username, html) {
  if (
    html.includes('login_and_signup_page') ||
    html.includes('"force_login"') ||
    (html.includes('/accounts/login') && !html.includes('"shortcode"'))
  ) {
    return null;
  }

  const fullNameRaw = html.match(/"full_name":"([^"]*)"/)?.[1];
  const profilePic =
    html.match(/"profile_pic_url_hd":"([^"]+)"/)?.[1] ??
    html.match(/"profile_pic_url":"([^"]+)"/)?.[1];

  const newest = pickNewestMirrorPost(html);
  let shortcode = newest?.shortcode;
  let isReel = newest?.isReel;
  let rawCaption = newest?.caption;
  let thumb = newest?.thumbUrl;

  if (!shortcode) {
    const scored = [];
    for (const match of html.matchAll(/"shortcode":"([A-Za-z0-9_-]+)"/g)) {
      const ts = decodeShortcodeToTimestampMs(match[1]);
      if (ts != null) scored.push({ shortcode: match[1], timestampMs: ts });
    }
    const best = scored.reduce((a, b) => (b.timestampMs > a.timestampMs ? b : a), scored[0]);
    shortcode = best?.shortcode;
    isReel = /instagram\.com\/reel\//.test(html) || html.includes('"is_video":true');
    rawCaption = html.match(/"edge_media_to_caption"[^}]*"text":"([^"]*)"/)?.[1];
    thumb = html.match(/"display_url":"([^"]+)"/)?.[1]?.replace(/\\u0026/g, '&');
  }

  if (!fullNameRaw && !profilePic && !shortcode) return null;

  return {
    username,
    displayName: fullNameRaw || `@${username}`,
    avatarUrl: profilePic?.replace(/\\u0026/g, '&'),
    latestShortcode: shortcode,
    latestIsReel: shortcode ? isReel : undefined,
    latestCaption: rawCaption,
    latestThumbUrl: thumb,
  };
}

function parseProfileFromWebApi(username, data) {
  const user = data?.data?.user;
  if (!user) return null;

  const edges = user.edge_owner_to_timeline_media?.edges ?? [];
  let best = null;
  for (const edge of edges) {
    const node = edge?.node;
    if (!node?.shortcode) continue;
    const takenAt = typeof node.taken_at_timestamp === 'number' ? node.taken_at_timestamp * 1000 : null;
    const fromCode = decodeShortcodeToTimestampMs(node.shortcode);
    const timestampMs = takenAt ?? fromCode ?? 0;
    if (!timestampMs) continue;
    if (!best || timestampMs > best.timestampMs) best = { node, timestampMs };
  }
  const node = best?.node;
  const caption = node?.edge_media_to_caption?.edges?.[0]?.node?.text;

  return {
    username: user.username?.toLowerCase() ?? username,
    displayName: user.full_name?.trim() || `@${username}`,
    avatarUrl: user.profile_pic_url_hd || user.profile_pic_url,
    bio: user.biography,
    latestShortcode: node?.shortcode,
    latestIsReel: Boolean(node?.is_video),
    latestCaption: caption,
    latestThumbUrl: node?.display_url,
  };
}

async function fetchWithProxy(url, init = {}) {
  const dispatcher = getProxyAgent();
  return undiciFetch(url, {
    ...init,
    ...(dispatcher ? { dispatcher } : {}),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function fetchViaOgInstagramProfile(username) {
  const url = `${OGINSTAGRAM_BASE}/${encodeURIComponent(username)}/`;
  const errors = [];

  for (const useProxy of [false, true]) {
    if (useProxy && !PROXY) continue;
    try {
      const res = useProxy
        ? await fetchWithProxy(url, {
            headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html,application/xhtml+xml' },
          })
        : await undiciFetch(url, {
            headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html,application/xhtml+xml' },
            signal: AbortSignal.timeout(TIMEOUT_MS),
          });
      if (!res.ok) {
        errors.push(`oginstagram${useProxy ? ' (proxy)' : ''} HTTP ${res.status}`);
        continue;
      }
      const html = await res.text();
      const parsed = parseProfileFromImginnHtml(username, html);
      if (parsed?.latestShortcode || parsed?.avatarUrl) return parsed;
      errors.push(`oginstagram${useProxy ? ' (proxy)' : ''} empty`);
    } catch (err) {
      errors.push(`oginstagram${useProxy ? ' (proxy)' : ''}: ${err.message}`);
    }
  }

  throw new Error(errors.join(' | ') || 'oginstagram empty or login wall');
}

async function fetchViaImginnMirrors(username) {
  const errors = [];
  for (const base of IMGINN_MIRRORS) {
    const host = base.replace(/^https?:\/\//, '');
    for (const useProxy of [false, true]) {
      if (useProxy && !PROXY) continue;
      try {
        const url = `${base}/${encodeURIComponent(username)}/`;
        const res = useProxy
          ? await fetchWithProxy(url, {
              headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html,application/xhtml+xml' },
            })
          : await undiciFetch(url, {
              headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html,application/xhtml+xml' },
              signal: AbortSignal.timeout(TIMEOUT_MS),
            });
        if (!res.ok) {
          errors.push(`${host}${useProxy ? ' (proxy)' : ''} HTTP ${res.status}`);
          continue;
        }
        const html = await res.text();
        const parsed = parseProfileFromImginnHtml(username, html);
        if (parsed?.latestShortcode || parsed?.avatarUrl) return parsed;
        errors.push(`${host}${useProxy ? ' (proxy)' : ''} empty`);
      } catch (err) {
        errors.push(`${host}${useProxy ? ' (proxy)' : ''}: ${err.message}`);
      }
    }
  }
  throw new Error(errors.join(' | '));
}

async function fetchViaWebProfileInfo(username) {
  const url = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`;
  const res = await fetchWithProxy(url, {
    headers: instagramApiHeaders(username),
  });
  if (!res.ok) throw new Error(`web_profile_info HTTP ${res.status}`);
  const json = await res.json();
  return parseProfileFromWebApi(username, json);
}

async function getBrowser() {
  if (!browserPromise) {
    const { chromium } = await import('playwright');
    browserPromise = chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      ...(PROXY ? { proxy: { server: PROXY } } : {}),
    });
  }
  return browserPromise;
}

async function scrapeWithPlaywright(username) {
  const browser = await getBrowser();
  const cookies = [
    {
      name: 'sessionid',
      value: SESSION_ID,
      domain: '.instagram.com',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'None',
    },
  ];
  if (CSRF_TOKEN) {
    cookies.push({
      name: 'csrftoken',
      value: CSRF_TOKEN,
      domain: '.instagram.com',
      path: '/',
      secure: true,
      sameSite: 'None',
    });
  }

  const context = await browser.newContext({
    userAgent: BROWSER_UA,
    locale: 'en-US',
    viewport: { width: 1280, height: 900 },
    storageState: { cookies },
  });
  try {
    const page = await context.newPage();
    await page.goto(`https://www.instagram.com/${encodeURIComponent(username)}/`, {
      waitUntil: 'domcontentloaded',
      timeout: TIMEOUT_MS,
    });
    await page.waitForTimeout(4000);
    const html = await page.content();
    return parseProfileFromMetaHtml(username, html);
  } finally {
    await context.close();
  }
}

async function scrapeProfile(username) {
  const errors = [];

  // Primary: OGInstagram (same host Discord unfurls for rich embeds).
  try {
    const fromOg = await fetchViaOgInstagramProfile(username);
    if (fromOg) return fromOg;
  } catch (err) {
    errors.push(`oginstagram: ${err.message}`);
  }

  // Fallback: imginn mirrors.
  try {
    const fromImginn = await fetchViaImginnMirrors(username);
    if (fromImginn) return fromImginn;
  } catch (err) {
    errors.push(`imginn: ${err.message}`);
  }

  // Anonymous Meta via WARP (no cookie). Session only if INSTAGRAM_ALLOW_SESSION=true
  // — Meta often suspends accounts used as scrapers.
  if (PROXY || (ALLOW_SESSION && SESSION_ID)) {
    try {
      const fromApi = await fetchViaWebProfileInfo(username);
      if (fromApi?.latestShortcode || fromApi?.displayName) return fromApi;
      errors.push('web_profile_info empty');
    } catch (err) {
      errors.push(err.message);
    }

    if (ALLOW_SESSION && SESSION_ID) {
      try {
        const fromPw = await scrapeWithPlaywright(username);
        if (fromPw) return fromPw;
        errors.push('playwright empty');
      } catch (err) {
        errors.push(`playwright: ${err.message}`);
      }
    }
  }

  throw new Error(errors.join(' | '));
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const path = (req.url || '/').split('?')[0];
  if (path === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        source: 'oginstagram',
        mirrors: [OGINSTAGRAM_BASE, ...IMGINN_MIRRORS],
        proxy: Boolean(PROXY),
        session: Boolean(ALLOW_SESSION && SESSION_ID),
        metaFallback: Boolean(PROXY || (ALLOW_SESSION && SESSION_ID)),
        allowSession: ALLOW_SESSION,
      }),
    );
    return;
  }

  const username = decodeURIComponent(path.replace(/^\//, '')).toLowerCase();
  if (!username || !/^[\w.]{1,30}$/.test(username)) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid username' }));
    return;
  }

  const cached = cache.get(username);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    res.writeHead(200, { 'Content-Type': 'application/json', 'X-Cache': 'HIT' });
    res.end(JSON.stringify(cached.profile));
    return;
  }

  try {
    const profile = await scrapeProfile(username);
    cache.set(username, { at: Date.now(), profile });
    res.writeHead(200, { 'Content-Type': 'application/json', 'X-Cache': 'MISS' });
    res.end(JSON.stringify(profile));
  } catch (err) {
    const msg = (err && err.message) || String(err);
    console.warn(`[instagram-proxy] @${username}: ${msg}`);
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: msg }));
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(
    `[instagram-proxy] :${PORT} source=sessionless-mirrors warp=${PROXY ? 'yes' : 'no'} session=${ALLOW_SESSION && SESSION_ID ? 'yes' : 'no'}`,
  );
});

process.on('SIGTERM', async () => {
  if (browserPromise) {
    try {
      const b = await browserPromise;
      await b.close();
    } catch {
      /* ignore */
    }
  }
  process.exit(0);
});
