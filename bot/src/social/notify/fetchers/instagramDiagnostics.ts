import { socialNotifyConfig } from '@/social/embed/config';
import { getSocialHttpProxy } from '@/social/notify/fetchers/http';
import { logger } from '@/utils/logger';

const FAIL_WARN_THRESHOLD = 3;
const failCounts = new Map<string, number>();

export function instagramSubKey(guildId: string, target: string): string {
  return `${guildId}:${target}`;
}

export function recordInstagramFetchSuccess(guildId: string, target: string): void {
  failCounts.delete(instagramSubKey(guildId, target));
}

export function recordInstagramFetchFailure(guildId: string, target: string, err: unknown): void {
  const key = instagramSubKey(guildId, target);
  const count = (failCounts.get(key) ?? 0) + 1;
  failCounts.set(key, count);
  const msg = (err as Error).message || String(err);

  if (count >= FAIL_WARN_THRESHOLD) {
    logger.warn(
      `[SocialNotify] instagram/${target} in ${guildId}: ${count} consecutive failures — ${msg}`,
    );
  } else {
    logger.debug(`[SocialNotify] instagram/${target}: ${msg}`);
  }
}

export function logInstagramStartupStatus(): void {
  const warp = getSocialHttpProxy() ? 'configured' : 'missing';
  const sidecar = socialNotifyConfig.instagramProxyUrl ? 'configured' : 'missing';
  const session = socialNotifyConfig.instagramSessionId ? 'yes' : 'no';
  logger.info(
    `[SocialNotify] Instagram: warp=${warp} sidecar=${sidecar} session=${session}`,
  );
}

export function formatInstagramFetchError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('429') || lower.includes('rate limit')) {
    return `${raw}\n\nMeta rate-limited this server. Enable WARP: \`docker compose --profile warp up -d warp-socks warp-proxy\` and set \`SOCIAL_HTTP_PROXY=http://warp-proxy:9091\`.`;
  }
  if (lower.includes('login') || lower.includes('401') || lower.includes('403')) {
    return `${raw}\n\nMeta blocked the request (login wall). Start WARP (\`SOCIAL_HTTP_PROXY\`), set \`INSTAGRAM_PROXY_URL\` to the sidecar, or add \`INSTAGRAM_SESSION_ID\` from a logged-in browser session.`;
  }
  if (!getSocialHttpProxy() && !socialNotifyConfig.instagramProxyUrl) {
    return `${raw}\n\nNo Instagram egress configured. Set \`SOCIAL_HTTP_PROXY=http://warp-proxy:9091\` (after starting WARP) or \`INSTAGRAM_PROXY_URL=http://instagram-proxy:3930\`.`;
  }
  return raw;
}
