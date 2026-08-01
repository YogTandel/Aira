import type { SocialStreamSettings } from '@/db/schema';
import { socialNotifyConfig } from '@/social/embed/config';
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
import { formatInstagramFetchError } from '@/social/notify/fetchers/instagramDiagnostics';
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
}): Promise<{ ok: true; warning?: string } | { ok: false; message: string }> {
  const count = await countGuildSubscriptions(options.guildId);
  if (!canAddMore(options.guildId, count)) {
    return { ok: false, message: 'Subscription limit reached for this server.' };
  }

  let verifiedTarget = options.target;
  let initialLastSeenId: string | null | undefined;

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
  } else if (options.platform === 'instagram') {
    try {
      verifiedTarget = await normalizeSubscribeTarget(options.platform, options.target);
      const content = await fetchPlatformContent(options.platform, verifiedTarget);
      initialLastSeenId = content.contents[0]?.contentId ?? null;
      if (!content.contents.length && socialNotifyConfig.instagramRequireVerify) {
        return {
          ok: false,
          message: formatInstagramFetchError(
            `Could not load posts for Instagram @${verifiedTarget}. Check WARP / instagram-proxy, then retry \`/social instagram find\`.`,
          ),
        };
      }
    } catch (err) {
      verifiedTarget = await normalizeSubscribeTarget(options.platform, options.target);
      if (!/^[\w.]{2,30}$/.test(verifiedTarget)) {
        return { ok: false, message: 'Invalid Instagram username.' };
      }
      if (socialNotifyConfig.instagramRequireVerify) {
        return {
          ok: false,
          message: formatInstagramFetchError(
            (err as Error).message ||
              `Could not verify Instagram @${verifiedTarget}. Run \`/social instagram find\` first.`,
          ),
        };
      }
    }
  } else {
    try {
      verifiedTarget = await normalizeSubscribeTarget(options.platform, options.target);
      await fetchPlatformContent(options.platform, verifiedTarget);
    } catch (err) {
      return {
        ok: false,
        message: `Could not verify ${options.label} target: ${(err as Error).message}`,
      };
    }
  }

  let meta: {
    target: string;
    platformId?: string;
    displayName: string;
    avatarUrl?: string;
  };

  try {
    meta = await resolveSubscriptionMeta(options.platform, verifiedTarget);
  } catch (err) {
    if (options.platform === 'instagram') {
      if (socialNotifyConfig.instagramRequireVerify) {
        return {
          ok: false,
          message: formatInstagramFetchError(
            `Could not load Instagram profile @${verifiedTarget}: ${(err as Error).message}`,
          ),
        };
      }
      const { instagramAvatarForDiscord } = await import('@/social/notify/instagramAvatar');
      meta = {
        target: verifiedTarget,
        displayName: `@${verifiedTarget}`,
        avatarUrl: instagramAvatarForDiscord(verifiedTarget),
      };
    } else {
      return {
        ok: false,
        message: `Could not load ${options.label} profile: ${(err as Error).message}`,
      };
    }
  }

  await addSubscription({
    guildId: options.guildId,
    channelId: options.channelId,
    platform: options.platform,
    target: meta.target,
    platformId: meta.platformId,
    displayName: meta.displayName,
    avatarUrl:
      options.platform === 'instagram'
        ? (await import('@/social/notify/instagramAvatar')).instagramAvatarForDiscord(
            meta.target,
            meta.avatarUrl,
          )
        : meta.avatarUrl,
    streamSettings: options.streamSettings,
    createdBy: options.createdBy,
    lastSeenId: options.platform === 'instagram' ? (initialLastSeenId ?? null) : undefined,
  });

  if (options.platform === 'instagram' && initialLastSeenId) {
    return {
      ok: true,
      warning: `Subscribed to **@${meta.target}**. You'll be notified when they post something new.`,
    };
  }

  return { ok: true };
}
