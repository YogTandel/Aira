import { createServer } from 'node:http';

const PORT = Number(process.env.PORT || 3930);
const PROXY = process.env.HTTP_PROXY || process.env.http_proxy || '';
const TIMEOUT_MS = Number(process.env.SCRAPE_TIMEOUT_MS || 45_000);

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function parseProfileFromHtml(username, html) {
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

async function fetchProfileHtml(username) {
  const url = `https://www.instagram.com/${encodeURIComponent(username)}/`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': BROWSER_UA,
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    ...(PROXY ? { proxy: PROXY } : {}),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Instagram HTTP ${res.status}`);
  return res.text();
}

async function scrapeWithPlaywright(username) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  try {
    const context = await browser.newContext({
      userAgent: BROWSER_UA,
      locale: 'en-US',
    });
    const page = await context.newPage();
    await page.goto(`https://www.instagram.com/${encodeURIComponent(username)}/`, {
      waitUntil: 'domcontentloaded',
      timeout: TIMEOUT_MS,
    });
    await page.waitForTimeout(2500);
    const html = await page.content();
    return parseProfileFromHtml(username, html);
  } finally {
    await browser.close();
  }
}

async function scrapeProfile(username) {
  try {
    const html = await fetchProfileHtml(username);
    const parsed = parseProfileFromHtml(username, html);
    if (parsed) return parsed;
  } catch {
    /* fall through to Playwright */
  }
  return scrapeWithPlaywright(username);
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
    res.end(JSON.stringify({ ok: true, proxy: Boolean(PROXY) }));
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
    if (!profile) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Login wall or empty profile' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(profile));
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: (err && err.message) || String(err) }));
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[instagram-proxy] listening on :${PORT} warp=${PROXY ? 'yes' : 'no'}`);
});
