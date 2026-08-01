import { socialNotifyConfig } from '@/social/embed/config';
import { getSocialHttpProxy } from '@/social/notify/fetchers/http';
import { logger } from '@/utils/logger';

export function logInstagramStartupStatus(): void {
  const warp = getSocialHttpProxy() ? 'yes' : 'no';
  const sidecar = socialNotifyConfig.instagramProxyUrl ? 'configured' : 'missing';
  const graph = socialNotifyConfig.instagramAccessToken ? 'optional-token-set' : 'none';
  logger.info(
    `[SocialNotify] Instagram: sessionless scrape warp=${warp} sidecar=${sidecar} graph=${graph}`,
  );
  if (!getSocialHttpProxy() && !socialNotifyConfig.instagramProxyUrl) {
    logger.warn(
      '[SocialNotify] Instagram: set SOCIAL_HTTP_PROXY (WARP) and/or INSTAGRAM_PROXY_URL — public mirrors often 403 from VPS IPs. Do not use INSTAGRAM_SESSION_ID (ban risk).',
    );
  }
}

/** Avoid stacking the same tip when formatInstagramFetchError is applied twice. */
function alreadyFormatted(raw: string): boolean {
  return (
    raw.includes('Public profile mirrors returned 403') ||
    raw.includes('sessionless') ||
    raw.includes('No egress configured') ||
    raw.includes('INSTAGRAM_PROXY_URL') ||
    raw.includes('SOCIAL_HTTP_PROXY') ||
    raw.includes('Do NOT put a personal Instagram session')
  );
}

export function formatInstagramFetchError(raw: string): string {
  if (alreadyFormatted(raw)) return raw;

  const lower = raw.toLowerCase();
  const allMirrors403 =
    (lower.includes('403') || lower.includes('forbidden')) &&
    (lower.includes('imginn') ||
      lower.includes('oginstagram') ||
      lower.includes('imgsed') ||
      lower.includes('pixwox') ||
      lower.includes('anonigs'));

  if (allMirrors403) {
    return [
      raw,
      '',
      'Public profile mirrors returned 403 (blocked from this server IP).',
      'Aira stays sessionless on purpose — INSTAGRAM_SESSION_ID often gets accounts suspended.',
      'What you can do:',
      '• Keep WARP up (`docker compose --profile warp up -d warp-socks warp-proxy`)',
      '• Run `instagram-proxy` (`docker compose --profile instagram-proxy up -d instagram-proxy`)',
      '• Set SOCIAL_HTTP_PROXY + INSTAGRAM_PROXY_URL in bot .env',
      'Do NOT put a personal Instagram session cookie in the bot.',
    ].join('\n');
  }

  if (lower.includes('429') || lower.includes('rate limit')) {
    return `${raw}\n\nRate limited — increase SOCIAL_NOTIFY_POLL_MS (e.g. 600000) and reduce subscriptions.`;
  }

  if (!getSocialHttpProxy() && !socialNotifyConfig.instagramProxyUrl) {
    return `${raw}\n\nNo egress configured. Set SOCIAL_HTTP_PROXY (WARP) and/or INSTAGRAM_PROXY_URL. Do not use session cookies.`;
  }

  return raw;
}
