import { socialNotifyConfig } from '@/social/embed/config';
import { logger } from '@/utils/logger';

export function logInstagramStartupStatus(): void {
  const token = socialNotifyConfig.instagramAccessToken ? 'set' : 'MISSING';
  logger.info(`[SocialNotify] Instagram: Graph API token=${token} (INSTAGRAM_ACCESS_TOKEN)`);
  if (token === 'MISSING') {
    logger.warn(
      '[SocialNotify] Instagram alerts disabled until INSTAGRAM_ACCESS_TOKEN is set (Creator/Business long-lived token).',
    );
  }
}

/** Avoid stacking the same tip when formatInstagramFetchError is applied twice. */
function alreadyFormatted(raw: string): boolean {
  return (
    raw.includes('INSTAGRAM_ACCESS_TOKEN') ||
    raw.includes('Instagram Graph') ||
    raw.includes('linked to @')
  );
}

export function formatInstagramFetchError(raw: string): string {
  if (alreadyFormatted(raw)) return raw;

  const lower = raw.toLowerCase();

  if (
    lower.includes('token') ||
    lower.includes('oauth') ||
    lower.includes('session has expired') ||
    lower.includes('invalid')
  ) {
    return [
      raw,
      '',
      'Instagram notify uses the Graph API (same as discord-instagram-reel-auto-notifier).',
      'Set INSTAGRAM_ACCESS_TOKEN to a long-lived Creator/Business token, then subscribe with that account’s @username.',
    ].join('\n');
  }

  if (!socialNotifyConfig.instagramAccessToken) {
    return `${raw}\n\nSet INSTAGRAM_ACCESS_TOKEN (Instagram Graph long-lived token for your Creator/Business account).`;
  }

  return raw;
}
