import type { Client } from 'discord.js';

import { socialNotifyConfig } from '@/social/embed/config';
import type { NotifyPlatform } from '@/social/notify/db';
import {
  isStreamPlatform,
  listEnabledSubscriptions,
  updateSubscriptionState,
  type NotifySubscription,
} from '@/social/notify/db';
import { fetchPlatformContent } from '@/social/notify/fetchers';
import {
  formatInstagramFetchError,
  logInstagramStartupStatus,
} from '@/social/notify/fetchers/instagramDiagnostics';
import {
  recordNotifyFetchFailure,
  recordNotifyFetchSuccess,
} from '@/social/notify/notifyFetchDiagnostics';
import { processStreamSubscription } from '@/social/notify/stream/processStreamSubscription';
import { processYoutubeSubscription } from '@/social/notify/youtube/processYoutubeSubscription';
import { buildAlertPayload } from '@/social/notify/ui/buildAlertEmbed';
import type { NotifyContent } from '@/social/notify/types';
import { logger } from '@/utils/logger';

let pollerTimer: ReturnType<typeof setInterval> | null = null;
let polling = false;

function eventAllowed(
  sub: NotifySubscription,
  content: NotifyContent,
): boolean {
  const events = sub.events ?? {};
  switch (content.kind) {
    case 'live':
      return events.live !== false;
    case 'upload':
      return events.upload !== false;
    case 'premiere':
      return events.premiere !== false;
    case 'short':
      return events.short !== false;
    case 'tweet':
      return events.tweet !== false;
    case 'post':
      return events.post !== false;
    default:
      return true;
  }
}

async function shouldAlert(
  sub: NotifySubscription,
  content: NotifyContent,
  live: boolean,
): Promise<boolean> {
  if (!eventAllowed(sub, content)) return false;

  if (content.kind === 'live') {
    if (sub.lastLive && live) return false;
    return true;
  }

  if (sub.lastSeenId === content.contentId) return false;
  return true;
}

async function postAlert(client: Client, sub: NotifySubscription, content: NotifyContent) {
  const channel = await client.channels.fetch(sub.channelId).catch(() => null);
  if (!channel || !('send' in channel) || typeof channel.send !== 'function') {
    // Throw so lastSeenId is not advanced — otherwise Instagram (and X) posts
    // get marked "seen" forever with no Discord message if the channel is gone
    // or the bot lacks access.
    throw new Error(
      `[Social] cannot post ${sub.platform}/${sub.target} — channel ${sub.channelId} missing or inaccessible`,
    );
  }

  const payload = buildAlertPayload(content, sub.streamSettings);

  if (content.platform === 'instagram' && typeof payload.content === 'string') {
    const { prefetchFixerUrlsAwait } = await import('@/social/embed/waitForEmbed');
    await prefetchFixerUrlsAwait([payload.content], 2_500);
  }

  await channel.send(payload);
}

async function processContentSubscription(client: Client, sub: NotifySubscription) {
  const result = await fetchPlatformContent(sub.platform as NotifyPlatform, sub.target);

  // Instagram soft-empty (profile OK, no shortcode) used to count as success and
  // silently skip the cycle — treat it as a fetch failure so it shows in logs.
  if (sub.platform === 'instagram' && !result.contents.length) {
    throw new Error(
      formatInstagramFetchError(
        `Instagram @${sub.target}: profile loaded but no latest post shortcode (mirrors may be stale).`,
      ),
    );
  }

  // If send throws, we never reach updateSubscriptionState — lastSeenId stays put
  // so the same post is retried next poll instead of being lost.
  for (const content of result.contents) {
    if (!(await shouldAlert(sub, content, result.live))) continue;
    await postAlert(client, sub, content);
  }

  const latest = result.contents[0];
  await updateSubscriptionState(sub.id, {
    lastLive: result.live,
    lastSeenId: latest?.contentId ?? sub.lastSeenId,
  });
}

async function processSubscription(client: Client, sub: NotifySubscription) {
  try {
    if (sub.platform === 'youtube') {
      await processYoutubeSubscription(client, sub);
      recordNotifyFetchSuccess(sub.platform, sub.guildId, sub.target);
      return;
    }
    if (isStreamPlatform(sub.platform as NotifyPlatform)) {
      await processStreamSubscription(client, sub);
      recordNotifyFetchSuccess(sub.platform, sub.guildId, sub.target);
      return;
    }
    await processContentSubscription(client, sub);
    recordNotifyFetchSuccess(sub.platform, sub.guildId, sub.target);
  } catch (err) {
    recordNotifyFetchFailure(sub.platform, sub.guildId, sub.target, err);
  }
}

async function pollOnce(client: Client) {
  if (polling) return;
  polling = true;
  try {
    const subs = await listEnabledSubscriptions();
    for (const sub of subs) {
      try {
        await processSubscription(client, sub);
      } catch (err) {
        logger.error('[Social] subscription poll failed:', err);
      }
      if (sub.platform === 'instagram') {
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
  } catch (err) {
    logger.error('[Social] poll failed:', err);
  } finally {
    polling = false;
  }
}

export function startSocialNotifyPoller(client: Client) {
  if (!socialNotifyConfig.enabled) {
    logger.info('[SocialNotify] Poller disabled (SOCIAL_NOTIFY_ENABLED=false)');
    return;
  }

  if (pollerTimer) return;

  logInstagramStartupStatus();
  logger.info(`[SocialNotify] Poller started (every ${socialNotifyConfig.pollMs}ms)`);
  void pollOnce(client);
  pollerTimer = setInterval(() => void pollOnce(client), socialNotifyConfig.pollMs);
}

export function stopSocialNotifyPoller() {
  if (pollerTimer) {
    clearInterval(pollerTimer);
    pollerTimer = null;
  }
}

export async function testSubscription(
  client: Client,
  sub: NotifySubscription,
  messageType?: 'online' | 'offline',
) {
  if (sub.platform === 'youtube') {
    const { testYoutubeSubscription } = await import(
      '@/social/notify/youtube/processYoutubeSubscription'
    );
    return testYoutubeSubscription(client, sub, messageType);
  }
  if (isStreamPlatform(sub.platform as NotifyPlatform)) {
    const { testStreamSubscription } = await import(
      '@/social/notify/stream/processStreamSubscription'
    );
    return testStreamSubscription(client, sub, messageType);
  }

  try {
    const result = await fetchPlatformContent(sub.platform as NotifyPlatform, sub.target);
    if (!result.contents.length) {
      if (sub.platform === 'instagram') {
        throw new Error(
          formatInstagramFetchError(
            'No posts found for this Instagram account (profile loaded but timeline empty).',
          ),
        );
      }
      throw new Error('No content found for this subscription');
    }
    await postAlert(client, sub, result.contents[0]);
  } catch (err) {
    if (sub.platform === 'instagram') {
      const msg = (err as Error).message;
      // fetchInstagramProfile already formats — don't stack the tip twice.
      throw new Error(msg.includes('Public profile mirrors') ? msg : formatInstagramFetchError(msg));
    }
    throw err;
  }
}
