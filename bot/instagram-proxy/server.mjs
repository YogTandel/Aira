import { createServer } from 'node:http';
import { ProxyAgent, fetch as undiciFetch } from 'undici';

const PORT = Number(process.env.PORT || 3930);
const PROXY = process.env.HTTP_PROXY || process.env.http_proxy || '';
const SESSION_ID = process.env.INSTAGRAM_SESSION_ID || '';
const CSRF_TOKEN = process.env.INSTAGRAM_CSRF_TOKEN || '';
const TIMEOUT_MS = Number(process.env.SCRAPE_TIMEOUT_MS || 45_000);
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS || 300_000);
const IG_WEB_APP_ID = '936619743392459';

/** Sessionless public-profile mirrors (no Meta login, suitable for public bots). */
const IMGINN_MIRRORS = ['https://imginn.com', 'https://imgsed.com'];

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
  if (!SESSION_ID) return {};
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

function parseProfileFromImginnHtml(username, html) {
  if (!html || html.length < 400) return null;
  if (/cf-challenge|just a moment/i.test(html) && !html.includes('/p/')) return null;

  const shortcode =
    html.match(/href="\/p\/([A-Za-z0-9_-]+)\/"/)?.[1] ??
    html.match(/href="\/reel\/([A-Za-z0-9_-]+)\/"/)?.[1];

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

  const caption =
    html.match(/class="item"[\s\S]{0,800}?<img alt="([^"]+)"/)?.[1] ??
    html.match(/<img alt="([^"]+)" src="[^"]*" data-src="/)?.[1];

  const thumb =
    html.match(/data-srcs="([^"]+)"/)?.[1]?.split(',')[0]?.trim() ??
    html.match(/class="item"[\s\S]{0,800}?data-src="([^"]+)"/)?.[1];

  const isReel = Boolean(
    shortcode && html.match(/href="\/reel\/([A-Za-z0-9_-]+)\/"/)?.[1] === shortcode,
  );

  if (!shortcode && !ogImage && displayName === `@${username}`) return null;

  return {
    username,
    displayName,
    avatarUrl: decodeHtmlAttr(ogImage),
    bio,
    latestShortcode: shortcode,
    latestIsReel: shortcode ? isReel : undefined,
    latestCaption: decodeHtmlAttr(caption),
    latestThumbUrl: decodeHtmlAttr(thumb),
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
  const shortcode =
    html.match(/"shortcode":"([A-Za-z0-9_-]+)"/)?.[1] ??
    html.match(/instagram\.com\/(?:p|reel)\/([A-Za-z0-9_-]+)/)?.[1];
  const isReel = /instagram\.com\/reel\//.test(html) || html.includes('"is_video":true');
  const rawCaption = html.match(/"edge_media_to_caption"[^}]*"text":"([^"]*)"/)?.[1];
  const thumb = html.match(/"display_url":"([^"]+)"/)?.[1]?.replace(/\\u0026/g, '&');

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
  const node = edges[0]?.node;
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

async function fetchViaImginnMirrors(username) {
  const errors = [];
  for (const base of IMGINN_MIRRORS) {
    const host = base.replace(/^https?:\/\//, '');
    try {
      const url = `${base}/${encodeURIComponent(username)}/`;
      // Fetch imginn directly — WARP datacenter IPs are more likely to be blocked.
      const res = await undiciFetch(url, {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html,application/xhtml+xml' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) {
        errors.push(`${host} HTTP ${res.status}`);
        continue;
      }
      const html = await res.text();
      const parsed = parseProfileFromImginnHtml(username, html);
      if (parsed?.latestShortcode || parsed?.avatarUrl) return parsed;
      errors.push(`${host} empty`);
    } catch (err) {
      errors.push(`${host}: ${err.message}`);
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

  // Primary: sessionless imginn mirrors (no Meta login, safe for public bots).
  try {
    const fromImginn = await fetchViaImginnMirrors(username);
    if (fromImginn) return fromImginn;
  } catch (err) {
    errors.push(`imginn: ${err.message}`);
  }

  // Optional last resort: Meta API with throwaway session cookie.
  if (SESSION_ID) {
    try {
      const fromApi = await fetchViaWebProfileInfo(username);
      if (fromApi?.latestShortcode || fromApi?.displayName) return fromApi;
      errors.push('web_profile_info empty');
    } catch (err) {
      errors.push(err.message);
    }

    try {
      const fromPw = await scrapeWithPlaywright(username);
      if (fromPw) return fromPw;
      errors.push('playwright empty');
    } catch (err) {
      errors.push(`playwright: ${err.message}`);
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
        source: 'imginn',
        mirrors: IMGINN_MIRRORS,
        proxy: Boolean(PROXY),
        session: Boolean(SESSION_ID),
        metaFallback: Boolean(SESSION_ID),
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
    `[instagram-proxy] :${PORT} source=imginn warp=${PROXY ? 'yes' : 'no'} session=${SESSION_ID ? 'yes' : 'no'}`,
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
