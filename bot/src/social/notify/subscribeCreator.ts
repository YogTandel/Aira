import type { SocialStreamSettings } from '@/db/schema';
import {
  addSubscription,
  canAddMore,
  countGuildSubscriptions,
  type NotifyPlatform,
} from '@/social/notify/db';
import {
  fetchPlatformContent,
  normalizeInstagramTarget,
  normalizeKickTarget,
  normalizeTwitchTarget,
  normalizeXTarget,
} from '@/social/notify/fetchers';
import { resolveSubscriptionMeta } from '@/social/notify/resolveSubscriptionMeta';

async function normalizeSubscribeTarget(
  platform: NotifyPlatform,
  target: string,
): Promise<string> {
  switch (platform) {
    case 'twitch':
      return normalizeTwitchTarget(target);
    case 'kick':
      return normalizeKickTarget(target);
    case 'x':
      return normalizeXTarget(target);
    case 'instagram':
      return normalizeInstagramTarget(target);
    default:
      return target.trim();
  }
}

export async function subscribeCreator(options: {
  guildId: string;
  channelId: string;
  platform: NotifyPlatform;
  label: string;
  target: string;
  createdBy: string;
  streamSettings?: SocialStreamSettings;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const count = await countGuildSubscriptions(options.guildId);
  if (!canAddMore(options.guildId, count)) {
    return { ok: false, message: 'Subscription limit reached for this server.' };
  }

  let verifiedTarget = options.target;
  if (options.platform === 'youtube') {
    const { verifyYoutubeChannel } = await import('@/social/notify/youtube/fetchChannelState');
    try {
      verifiedTarget = await verifyYoutubeChannel(options.target);
    } catch (err) {
      return {
        ok: false,
        message: `Could not verify ${options.label} target: ${(err as Error).message}`,
      };
    }
  } else {
    try {
      verifiedTarget = await normalizeSubscribeTarget(options.platform, options.target);
      const fetched = await fetchPlatformContent(options.platform, verifiedTarget);
      if (
        options.platform === 'instagram' &&
        (!fetched.contents || fetched.contents.length === 0)
      ) {
        // Profile may exist with no posts yet — meta resolve below still proves the account.
      }
    } catch (err) {
      return {
        ok: false,
        message: `Could not verify ${options.label} target: ${(err as Error).message}`,
      };
    }
  }

  let meta;
  try {
    meta = await resolveSubscriptionMeta(options.platform, verifiedTarget);
  } catch (err) {
    return {
      ok: false,
      message: `Could not load ${options.label} profile: ${(err as Error).message}`,
    };
  }

  await addSubscription({
    guildId: options.guildId,
    channelId: options.channelId,
    platform: options.platform,
    target: meta.target,
    platformId: meta.platformId,
    displayName: meta.displayName,
    avatarUrl: meta.avatarUrl,
    streamSettings: options.streamSettings,
    createdBy: options.createdBy,
  });

  return { ok: true };
}
