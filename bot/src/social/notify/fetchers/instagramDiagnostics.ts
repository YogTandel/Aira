import { socialNotifyConfig } from '@/social/embed/config';
import { getSocialHttpProxy } from '@/social/notify/fetchers/http';
import { logger } from '@/utils/logger';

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
