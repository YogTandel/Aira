import { logger } from '@/utils/logger';

const failCounts = new Map<string, number>();

function subKey(platform: string, guildId: string, target: string): string {
  return `${platform}:${guildId}:${target.toLowerCase()}`;
}

export function recordNotifyFetchSuccess(
  platform: string,
  guildId: string,
  target: string,
): void {
  failCounts.delete(subKey(platform, guildId, target));
}

/** Log routine poll failures at debug; warn only after repeated consecutive failures. */
export function recordNotifyFetchFailure(
  platform: string,
  guildId: string,
  target: string,
  err: unknown,
): void {
  const key = subKey(platform, guildId, target);
  const count = (failCounts.get(key) ?? 0) + 1;
  failCounts.set(key, count);
  const msg = (err as Error).message || String(err);

  // Channel/permission issues won't self-heal like a transient API blip — log immediately.
  const isConfigError =
    msg.includes('channel') && (msg.includes('missing') || msg.includes('inaccessible'));

  if (isConfigError || (count >= 3 && count % 3 === 0)) {
    logger.warn(
      `[SocialNotify] ${platform}/${target} in ${guildId}: ${count} consecutive failures — ${msg}`,
    );
  }
}
