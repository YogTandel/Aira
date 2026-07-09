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

  try {
    await fetchPlatformContent(options.platform, options.target);
  } catch (err) {
    return {
      ok: false,
      message: `Could not verify ${options.label} target: ${(err as Error).message}`,
    };
  }

  await addSubscription({
    guildId: options.guildId,
    channelId: options.channelId,
    platform: options.platform,
    target: options.target,
    streamSettings: options.streamSettings,
    createdBy: options.createdBy,
  });

  return { ok: true };
}
