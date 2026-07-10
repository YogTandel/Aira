import type { SocialStreamSettings } from '@/db/schema';
import {
  addSubscription,
  canAddMore,
  countGuildSubscriptions,
  type NotifyPlatform,
} from '@/social/notify/db';
import { fetchPlatformContent } from '@/social/notify/fetchers';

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

  let target = options.target;
  if (options.platform === 'youtube') {
    const { verifyYoutubeChannel } = await import('@/social/notify/youtube/fetchChannelState');
    try {
      target = await verifyYoutubeChannel(options.target);
    } catch (err) {
      return {
        ok: false,
        message: `Could not verify ${options.label} target: ${(err as Error).message}`,
      };
    }
  } else {
    try {
      await fetchPlatformContent(options.platform, target);
    } catch (err) {
      return {
        ok: false,
        message: `Could not verify ${options.label} target: ${(err as Error).message}`,
      };
    }
  }

  await addSubscription({
    guildId: options.guildId,
    channelId: options.channelId,
    platform: options.platform,
    target,
    streamSettings: options.streamSettings,
    createdBy: options.createdBy,
  });

  return { ok: true };
}
