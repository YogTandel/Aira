import { createServer } from 'node:http';
import { ProxyAgent, fetch as undiciFetch } from 'undici';

const PORT = Number(process.env.PORT || 3930);
const PROXY = process.env.HTTP_PROXY || process.env.http_proxy || '';
const SESSION_ID = process.env.INSTAGRAM_SESSION_ID || '';
const TIMEOUT_MS = Number(process.env.SCRAPE_TIMEOUT_MS || 45_000);
const IG_WEB_APP_ID = '936619743392459';

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let browserPromise = null;
/** @type {ProxyAgent | null} */
let proxyAgent = null;

function getProxyAgent() {
  if (!PROXY) return undefined;
  if (!proxyAgent) proxyAgent = new ProxyAgent(PROXY);
  return proxyAgent;
}

function cookieHeader() {
  if (!SESSION_ID) return {};
  return { Cookie: `sessionid=${SESSION_ID}; ig_nrcb=1` };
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

function parseProfileFromHtml(username, html) {
  if (
    html.includes('login_and_signup_page') ||
    html.includes('"force_login"') ||
    (html.includes('/accounts/login') && !html.includes('"shortcode"'))
  ) {
    return null;
  }

  // Newer IG embeds: "code":"SHORTCODE" on timeline items
  const fullNameRaw = html.match(/"full_name":"([^"]*)"/)?.[1];
  const profilePic =
    html.match(/"profile_pic_url_hd":"([^"]+)"/)?.[1] ??
    html.match(/"profile_pic_url":"([^"]+)"/)?.[1] ??
    html.match(/property="og:image" content="([^"]+)"/)?.[1];
  const shortcode =
    html.match(/"shortcode":"([A-Za-z0-9_-]+)"/)?.[1] ??
    html.match(/"code":"([A-Za-z0-9_-]{11})"/)?.[1] ??
    html.match(/instagram\.com\/(?:p|reel)\/([A-Za-z0-9_-]+)/)?.[1];
  const isReel = /instagram\.com\/reel\//.test(html) || html.includes('"is_video":true');
  const rawCaption =
    html.match(/"edge_media_to_caption"[^}]*"text":"([^"]*)"/)?.[1] ??
    html.match(/property="og:description" content="([^"]+)"/)?.[1];
  const thumb =
    html.match(/"display_url":"([^"]+)"/)?.[1]?.replace(/\\u0026/g, '&') ??
    html.match(/property="og:image" content="([^"]+)"/)?.[1];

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

async function fetchWithProxy(url, init = {}) {
  const dispatcher = getProxyAgent();
  return undiciFetch(url, {
    ...init,
    ...(dispatcher ? { dispatcher } : {}),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function fetchViaWebProfileInfo(username) {
  const url = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`;
  const res = await fetchWithProxy(url, {
    headers: {
      'User-Agent': BROWSER_UA,
      Accept: '*/*',
      'Accept-Language': 'en-US,en;q=0.9',
      'X-IG-App-ID': IG_WEB_APP_ID,
      'X-Requested-With': 'XMLHttpRequest',
      Referer: `https://www.instagram.com/${encodeURIComponent(username)}/`,
      ...cookieHeader(),
    },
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
  const context = await browser.newContext({
    userAgent: BROWSER_UA,
    locale: 'en-US',
    ...(SESSION_ID
      ? {
          storageState: {
            cookies: [
              {
                name: 'sessionid',
                value: SESSION_ID,
                domain: '.instagram.com',
                path: '/',
                httpOnly: true,
                secure: true,
                sameSite: 'None',
              },
            ],
          },
        }
      : {}),
  });
  try {
    const page = await context.newPage();
    await page.goto(`https://www.instagram.com/${encodeURIComponent(username)}/`, {
      waitUntil: 'domcontentloaded',
      timeout: TIMEOUT_MS,
    });
    await page.waitForTimeout(3000);
    const html = await page.content();
    return parseProfileFromHtml(username, html);
  } finally {
    await context.close();
  }
}

async function scrapeProfile(username) {
  const errors = [];

  try {
    const fromApi = await fetchViaWebProfileInfo(username);
    if (fromApi?.latestShortcode || fromApi?.displayName) return fromApi;
    errors.push('web_profile_info empty');
  } catch (err) {
    errors.push(err.message);
  }

  try {
    const url = `https://www.instagram.com/${encodeURIComponent(username)}/`;
    const res = await fetchWithProxy(url, {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
        ...cookieHeader(),
      },
    });
    if (res.ok) {
      const html = await res.text();
      const parsed = parseProfileFromHtml(username, html);
      if (parsed) return parsed;
      errors.push('HTML login wall or empty');
    } else {
      errors.push(`HTML HTTP ${res.status}`);
    }
  } catch (err) {
    errors.push(err.message);
  }

  try {
    const fromPw = await scrapeWithPlaywright(username);
    if (fromPw) return fromPw;
    errors.push('playwright login wall or empty');
  } catch (err) {
    errors.push(`playwright: ${err.message}`);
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
        proxy: Boolean(PROXY),
        session: Boolean(SESSION_ID),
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

  try {
    const profile = await scrapeProfile(username);
    res.writeHead(200, { 'Content-Type': 'application/json' });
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
    `[instagram-proxy] :${PORT} warp=${PROXY ? 'yes' : 'no'} session=${SESSION_ID ? 'yes' : 'no'}`,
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
