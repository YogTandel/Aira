import type { Client, TextChannel } from 'discord.js';

import type { SocialNotifyEvents } from '@/db/schema';
import type { NotifySubscription } from '@/social/notify/db';
import { DEFAULT_EVENTS, subscriptionLookupTarget, updateStreamAlertState } from '@/social/notify/db';
import { processStreamSubscription } from '@/social/notify/stream/processStreamSubscription';
import { buildAlertPayload } from '@/social/notify/ui/buildAlertEmbed';
import {
  buildYoutubeContentFromVideo,
  fetchLatestPublishableVideo,
  fetchYoutubeChannelInfo,
  fetchYoutubeStreamState,
} from '@/social/notify/youtube/fetchChannelState';
import { resolveYoutubeChannelId } from '@/social/notify/youtube/resolveChannel';

async function postContentAlert(
  client: Client,
  sub: NotifySubscription,
  payload: ReturnType<typeof buildAlertPayload>,
  settings?: NotifySubscription['streamSettings'],
) {
  const channel = await client.channels.fetch(sub.channelId).catch(() => null);
  if (!channel || !('send' in channel) || typeof channel.send !== 'function') return;

  const withMentions = settings?.pingRoleId
    ? {
        ...payload,
        allowedMentions: { roles: [settings.pingRoleId] },
      }
    : payload;

  await channel.send(withMentions);
}

function contentEventAllowed(events: SocialNotifyEvents, kind: 'upload' | 'short'): boolean {
  if (kind === 'short') return events.short !== false;
  return events.upload !== false;
}

export async function processYoutubeSubscription(client: Client, sub: NotifySubscription) {
  await processStreamSubscription(client, sub);

  const lookup = subscriptionLookupTarget(sub);
  const streamState = await fetchYoutubeStreamState(lookup).catch(() => ({ live: false }));
  if (streamState.live) return;

  const channelId = await resolveYoutubeChannelId(lookup);
  if (!channelId) return;

  const latest = await fetchLatestPublishableVideo(channelId);
  if (!latest || (latest.kind !== 'upload' && latest.kind !== 'short')) return;

  const events = sub.events ?? DEFAULT_EVENTS.youtube;
  if (!contentEventAllowed(events, latest.kind)) return;
  if (sub.lastSeenId === latest.contentId) return;

  const channel = await fetchYoutubeChannelInfo(channelId);
  const content = buildYoutubeContentFromVideo(latest.video, channel, latest.kind);
  const payload = buildAlertPayload(content);

  let rolePrefix = '';
  if (sub.streamSettings?.pingRoleId) {
    rolePrefix = `<@&${sub.streamSettings.pingRoleId}> `;
  }

  await postContentAlert(
    client,
    sub,
    { ...payload, content: `${rolePrefix}${payload.content ?? ''}`.trim() },
    sub.streamSettings,
  );

  await updateStreamAlertState(sub.id, { lastSeenId: latest.contentId });
}

export async function testYoutubeSubscription(
  client: Client,
  sub: NotifySubscription,
  messageType?: 'online' | 'offline',
) {
  if (messageType === 'offline' || messageType === 'online') {
    const { testStreamSubscription } = await import(
      '@/social/notify/stream/processStreamSubscription'
    );
    return testStreamSubscription(client, sub, messageType);
  }

  const channelId = await resolveYoutubeChannelId(subscriptionLookupTarget(sub));
  if (!channelId) throw new Error('Could not resolve YouTube channel');

  const latest = await fetchLatestPublishableVideo(channelId);
  if (!latest) {
    throw new Error(
      'No publishable video found (scheduled/upcoming videos are ignored until they go live or publish)',
    );
  }

  const channel = await fetchYoutubeChannelInfo(channelId);
  const content = buildYoutubeContentFromVideo(latest.video, channel, latest.kind as 'upload' | 'short');
  const payload = buildAlertPayload(content);
  await postContentAlert(client, sub, payload, sub.streamSettings);
}
