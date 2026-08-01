export const socialEmbedConfig = {
  enabled: process.env.SOCIAL_EMBED_ENABLED !== 'false',
  ogInstagramBaseUrl: (process.env.OGINSTAGRAM_BASE_URL || 'https://oginstagram.com').replace(
    /\/$/,
    '',
  ),
  fixers: {
    youtube: 'koutube.com',
    twitch: 'fxtwitch.seria.moe',
    twitter: 'fxtwitter.com',
    kick: 'clkick.com',
  },
} as const;

export const socialNotifyConfig = {
  enabled: process.env.SOCIAL_NOTIFY_ENABLED !== 'false',
  pollMs: Number(process.env.SOCIAL_NOTIFY_POLL_MS) || 180_000,
  maxPerGuild: Number(process.env.SOCIAL_NOTIFY_MAX_PER_GUILD) || 25,
  twitchClientId: process.env.TWITCH_CLIENT_ID?.trim() || '',
  twitchClientSecret: process.env.TWITCH_CLIENT_SECRET?.trim() || '',
  youtubeApiKey: process.env.YOUTUBE_API_KEY?.trim() || '',
  xBearerToken: readBearerToken(process.env.X_BEARER_TOKEN),
  /**
   * Instagram Graph API long-lived token for the linked Creator/Business account.
   * Required for /social instagram notify (same role as ACCESS_TOKEN in the
   * discord-instagram-reel-auto-notifier reference).
   */
  instagramAccessToken: process.env.INSTAGRAM_ACCESS_TOKEN?.trim() || '',
  /** HTML/JSON profile proxy: GET {base}/{username}. (legacy scrape — unused by Graph notify) */
  instagramProxyUrl: process.env.INSTAGRAM_PROXY_URL?.trim() || '',
  /**
   * Optional sessionid cookie — NOT recommended (Meta often suspends accounts).
   * Only used when INSTAGRAM_ALLOW_SESSION=true.
   */
  instagramSessionId: process.env.INSTAGRAM_SESSION_ID?.trim() || '',
  /** Explicit opt-in to use INSTAGRAM_SESSION_ID (default: false — ban risk). */
  instagramAllowSession: process.env.INSTAGRAM_ALLOW_SESSION === 'true',
  /** When true (default), /instagram subscribe fails if Graph verify fails. */
  instagramRequireVerify: process.env.INSTAGRAM_REQUIRE_VERIFY !== 'false',
  /**
   * HTTP CONNECT proxy for Meta scrapes (e.g. http://warp-proxy:9091).
   * Falls back to LAVALINK_HTTP_PROXY_* when unset so WARP can be shared.
   */
  socialHttpProxy: process.env.SOCIAL_HTTP_PROXY?.trim() || '',
  webhookBaseUrl: process.env.AIRA_WEBHOOK_BASE_URL?.trim().replace(/\/$/, '') || '',
  botWebhookPort: Number(process.env.BOT_WEBHOOK_PORT) || 3920,
} as const;

function readBearerToken(raw: string | undefined): string {
  const trimmed = raw?.trim() || '';
  if (!trimmed) return '';
  if (!trimmed.includes('%')) return trimmed;
  try {
    return decodeURIComponent(trimmed);
  } catch {
    return trimmed;
  }
}

export const platformColors = {
  youtube: 0xff0000,
  twitch: 0x9146ff,
  kick: 0x53fc18,
  x: 0x1d9bf0,
  instagram: 0xff0069,
} as const;
