import { socialNotifyConfig } from '@/social/embed/config';
import { getSocialHttpProxy } from '@/social/notify/fetchers/http';
import { logger } from '@/utils/logger';

export function logInstagramStartupStatus(): void {
  const warp = getSocialHttpProxy() ? 'yes' : 'no';
  const sidecar = socialNotifyConfig.instagramProxyUrl ? 'configured' : 'missing';
  const session =
    socialNotifyConfig.instagramAllowSession && socialNotifyConfig.instagramSessionId
      ? 'yes (opt-in, ban risk)'
      : 'no (sessionless)';
  logger.info(
    `[SocialNotify] Instagram: mirrors+sidecar warp=${warp} sidecar=${sidecar} session=${session}`,
  );
}

/** Avoid stacking the same tip when formatInstagramFetchError is applied twice. */
function alreadyFormatted(raw: string): boolean {
  return (
    raw.includes('Public profile mirrors returned 403') ||
    raw.includes('sessionless mirrors') ||
    raw.includes('No egress configured') ||
    raw.includes('Rate limited — increase SOCIAL_NOTIFY_POLL_MS')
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
      '• Keep WARP up (`docker compose --profile warp up -d warp-socks warp-proxy`) and retry later',
      '• Recreate `instagram-proxy` so it retries extra mirrors (pixwox / anonigs)',
      '• Wait — third-party mirrors unblock unpredictably',
      'Do NOT put a personal Instagram session cookie in the bot.',
    ].join('\n');
  }

  if (lower.includes('imginn') && (lower.includes('403') || lower.includes('empty'))) {
    return `${raw}\n\nPublic profile mirror blocked or empty. Retry later — session cookies are not recommended (ban risk).`;
  }
  if (lower.includes('429') || lower.includes('rate limit')) {
    return `${raw}\n\nRate limited — increase SOCIAL_NOTIFY_POLL_MS (e.g. 600000) and reduce subscriptions.`;
  }
  if (!getSocialHttpProxy() && !socialNotifyConfig.instagramProxyUrl) {
    return `${raw}\n\nNo egress configured. Set SOCIAL_HTTP_PROXY or INSTAGRAM_PROXY_URL.`;
  }
  return raw;
}
