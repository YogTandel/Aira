import { socialNotifyConfig } from '@/social/embed/config';
import { getSocialHttpProxy } from '@/social/notify/fetchers/http';
import { logger } from '@/utils/logger';

const failCounts = new Map<string, number>();

export function instagramSubKey(guildId: string, target: string): string {
  return `${guildId}:${target.toLowerCase()}`;
}

export function recordInstagramFetchSuccess(guildId: string, target: string): void {
  failCounts.delete(instagramSubKey(guildId, target));
}

export function recordInstagramFetchFailure(guildId: string, target: string, err: unknown): void {
  const key = instagramSubKey(guildId, target);
  const count = (failCounts.get(key) ?? 0) + 1;
  failCounts.set(key, count);
  const msg = (err as Error).message;
  if (count >= 3 && count % 3 === 0) {
    logger.warn(
      `[SocialNotify] instagram/${target} in ${guildId}: ${count} consecutive failures — ${msg}`,
    );
  } else {
    logger.debug(`[SocialNotify] instagram/${target}: ${msg}`);
  }
}

export function logInstagramStartupStatus(): void {
  const warp = getSocialHttpProxy() ? 'yes' : 'no';
  const sidecar = socialNotifyConfig.instagramProxyUrl ? 'configured' : 'missing';
  const session = socialNotifyConfig.instagramSessionId ? 'yes (optional fallback)' : 'no';
  logger.info(
    `[SocialNotify] Instagram: source=oginstagram warp=${warp} sidecar=${sidecar} session=${session}`,
  );
}

export function formatInstagramFetchError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('imginn') && (lower.includes('403') || lower.includes('empty'))) {
    return `${raw}\n\nPublic profile mirror (imginn) blocked or empty. Retry later or check the username is public.`;
  }
  if (lower.includes('429') || lower.includes('rate limit')) {
    return `${raw}\n\nRate limited — increase SOCIAL_NOTIFY_POLL_MS (e.g. 600000) and reduce subscriptions.`;
  }
  if (!getSocialHttpProxy() && !socialNotifyConfig.instagramProxyUrl) {
    return `${raw}\n\nNo egress configured. Set SOCIAL_HTTP_PROXY or INSTAGRAM_PROXY_URL, or rely on direct imginn fetch.`;
  }
  return raw;
}
