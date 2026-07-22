import { socialNotifyConfig } from '@/social/embed/config';
import { getSocialHttpProxy } from '@/social/notify/fetchers/http';
import { logger } from '@/utils/logger';

export function logInstagramStartupStatus(): void {
  const warp = getSocialHttpProxy() ? 'yes' : 'no';
  const sidecar = socialNotifyConfig.instagramProxyUrl ? 'configured' : 'missing';
  const session = socialNotifyConfig.instagramSessionId ? 'yes' : 'no';
  logger.info(
    `[SocialNotify] Instagram: mirrors+sidecar warp=${warp} sidecar=${sidecar} session=${session}`,
  );
}

/** Avoid stacking the same tip when formatInstagramFetchError is applied twice. */
function alreadyFormatted(raw: string): boolean {
  return (
    raw.includes('Public profile mirrors returned 403') ||
    raw.includes('Set INSTAGRAM_SESSION_ID') ||
    raw.includes('No egress configured') ||
    raw.includes('Rate limited — increase SOCIAL_NOTIFY_POLL_MS')
  );
}

export function formatInstagramFetchError(raw: string): string {
  if (alreadyFormatted(raw)) return raw;

  const lower = raw.toLowerCase();
  const allMirrors403 =
    (lower.includes('403') || lower.includes('forbidden')) &&
    (lower.includes('imginn') || lower.includes('oginstagram') || lower.includes('imgsed'));

  if (allMirrors403) {
    const hasSession = Boolean(socialNotifyConfig.instagramSessionId);
    const hasWarp = Boolean(getSocialHttpProxy());
    if (!hasSession) {
      return [
        raw,
        '',
        'Public profile mirrors returned 403 (blocked from this server IP).',
        'Fix: set `INSTAGRAM_SESSION_ID` from a throwaway Instagram account in `bot/.env`,',
        'ensure WARP is up (`docker compose --profile warp up -d warp-socks warp-proxy`),',
        'set `INSTAGRAM_HTTP_PROXY=http://warp-proxy:9091`, then recreate `instagram-proxy` + `aira-manager`.',
      ].join('\n');
    }
    if (!hasWarp) {
      return [
        raw,
        '',
        'Mirrors blocked and Meta session is set, but SOCIAL_HTTP_PROXY / WARP is missing.',
        'Start WARP: `docker compose --profile warp up -d warp-socks warp-proxy` and set SOCIAL_HTTP_PROXY=http://warp-proxy:9091',
      ].join('\n');
    }
    return [
      raw,
      '',
      'Mirrors blocked; Meta session fallback also failed — refresh INSTAGRAM_SESSION_ID (cookie expired) or retry later.',
    ].join('\n');
  }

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
