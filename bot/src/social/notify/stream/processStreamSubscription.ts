import type { Client, TextChannel } from 'discord.js';

import type { SocialStreamSnapshot } from '@/db/schema';
import type { NotifyPlatform, NotifySubscription } from '@/social/notify/db';
import { subscriptionLookupTarget, updateSubscriptionState, updateStreamAlertState } from '@/social/notify/db';
import { buildStreamAlertPayload } from '@/social/notify/stream/buildStreamAlertEmbed';
import {
  fetchKickStreamState,
  fetchTwitchStreamState,
  fetchTwitchVodForStream,
  kickOfflineSnapshot,
  snapshotChanged,
  type StreamStateResult,
} from '@/social/notify/stream/fetchStreamState';
import { fetchYoutubeStreamState } from '@/social/notify/youtube/fetchChannelState';
import type { SocialNotifyEvents } from '@/db/schema';
import { DEFAULT_EVENTS } from '@/social/notify/db';

async function fetchState(
  platform: NotifyPlatform,
  target: string,
): Promise<StreamStateResult> {
  if (platform === 'twitch') return fetchTwitchStreamState(target);
  if (platform === 'youtube') return fetchYoutubeStreamState(target);
  return fetchKickStreamState(target);
}

function streamEventAllowed(
  sub: NotifySubscription,
  snapshot?: { broadcastKind?: 'live' | 'premiere' },
): boolean {
  const events: SocialNotifyEvents = sub.events ?? DEFAULT_EVENTS[sub.platform as NotifyPlatform] ?? {};
  if (snapshot?.broadcastKind === 'premiere') return events.premiere !== false;
  return events.live !== false;
}

async function getChannel(client: Client, channelId: string): Promise<TextChannel | null> {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel?.isTextBased() || !('send' in channel)) return null;
  return channel as TextChannel;
}

function buildPayload(
  sub: NotifySubscription,
  status: 'online' | 'offline',
  snapshot: SocialStreamSnapshot,
  nativeLinkInContent = false,
) {
  return buildStreamAlertPayload({
    platform: sub.platform as 'twitch' | 'kick' | 'youtube',
    target: sub.target,
    status,
    snapshot,
    settings: sub.streamSettings,
    nativeLinkInContent,
  });
}

/** Always post a new message (live / offline transitions). */
async function sendAlert(
  client: Client,
  sub: NotifySubscription,
  status: 'online' | 'offline',
  snapshot: SocialStreamSnapshot,
): Promise<string | null> {
  const channel = await getChannel(client, sub.channelId);
  if (!channel) return null;
  // YouTube/Twitch: include official URL so Discord unfurls natively (not koutube).
  // Kick: custom embed only — Kick links do not embed well in Discord.
  const msg = await channel.send(buildPayload(sub, status, snapshot, true));
  return msg.id;
}

/** Edit the active live message when title/game/thumbnail changes mid-stream. */
async function updateActiveAlert(
  client: Client,
  sub: NotifySubscription,
  snapshot: SocialStreamSnapshot,
): Promise<string | null> {
  const channel = await getChannel(client, sub.channelId);
  if (!channel) return null;

  // Mid-stream edits keep the custom embed (Kick). YT/Twitch live alerts use
  // native link unfurls from sendAlert and are not edited in place.
  if (sub.platform === 'youtube' || sub.platform === 'twitch') {
    return sub.activeMessageId;
  }

  const payload = buildPayload(sub, 'online', snapshot, false);

  if (sub.activeMessageId) {
    try {
      const msg = await channel.messages.fetch(sub.activeMessageId);
      await msg.edit(payload);
      return msg.id;
    } catch {
      // message deleted — send fresh
    }
  }

  const msg = await channel.send(payload);
  return msg.id;
}

async function deleteActiveMessage(client: Client, sub: NotifySubscription) {
  if (!sub.activeMessageId) return;
  const channel = await getChannel(client, sub.channelId);
  if (!channel) return;
  await channel.messages.delete(sub.activeMessageId).catch(() => null);
}

export async function processStreamSubscription(client: Client, sub: NotifySubscription) {
  const platform = sub.platform as 'twitch' | 'kick' | 'youtube';
  const lookupTarget = subscriptionLookupTarget(sub);
  const display = sub.displayName ?? sub.target;
  const state = await fetchState(platform, lookupTarget);
  const wasLive = sub.lastLive;
  const isLive = state.live;

  // ── Went live ──────────────────────────────────────────────────────────
  if (isLive && !wasLive) {
    if (!state.snapshot || !state.streamId) return;

    if (!streamEventAllowed(sub, state.snapshot)) {
      await updateStreamAlertState(sub.id, {
        lastLive: true,
        lastSeenId: state.streamId,
        activeStreamId: state.streamId,
      });
      return;
    }

    const messageId = await sendAlert(client, sub, 'online', state.snapshot);
    await updateStreamAlertState(sub.id, {
      lastLive: true,
      lastSeenId: state.streamId,
      activeMessageId: messageId,
      activeStreamId: state.streamId,
      activeStreamStartedAt: state.startedAt ?? new Date().toISOString(),
      streamSnapshot: state.snapshot,
    });
    return;
  }

  // ── Still live — update on title/game/thumbnail change ─────────────────
  if (isLive && wasLive && state.snapshot) {
    if (snapshotChanged(sub.streamSnapshot, state.snapshot)) {
      const messageId = await updateActiveAlert(client, sub, state.snapshot);
      await updateStreamAlertState(sub.id, {
        activeMessageId: messageId ?? sub.activeMessageId,
        streamSnapshot: state.snapshot,
        activeStreamId: state.streamId ?? sub.activeStreamId,
      });
    }
    return;
  }

  // ── Went offline ───────────────────────────────────────────────────────
  if (!isLive && wasLive) {
    let snapshot: SocialStreamSnapshot =
      sub.streamSnapshot ??
      state.snapshot ?? {
        title: `${display} is offline`,
        login: sub.target,
        displayName: display,
      };

    if (platform === 'twitch' && sub.activeStreamId && snapshot.broadcasterId) {
      const vod = await fetchTwitchVodForStream(snapshot.broadcasterId, sub.activeStreamId);
      snapshot = { ...snapshot, ...vod };
      if (sub.activeStreamStartedAt) {
        const ended = new Date().toISOString();
        const ms =
          new Date(ended).getTime() - new Date(sub.activeStreamStartedAt).getTime();
        snapshot.vodDuration =
          snapshot.vodDuration ??
          `${Math.floor(ms / 3_600_000)}h ${Math.floor((ms % 3_600_000) / 60_000)}m`.replace(
            /^0h /,
            '',
          );
      }
    } else if (platform === 'kick') {
      snapshot = kickOfflineSnapshot(
        snapshot,
        sub.activeStreamStartedAt ?? undefined,
        new Date().toISOString(),
      );
    } else if (platform === 'youtube') {
      snapshot = {
        ...snapshot,
        vodUrl: snapshot.vodUrl ?? `https://www.youtube.com/watch?v=${sub.activeStreamId}`,
        vodThumbnailUrl: snapshot.vodThumbnailUrl ?? snapshot.thumbnailUrl,
        thumbnailUrl:
          snapshot.thumbnailUrl ??
          snapshot.vodThumbnailUrl ??
          (sub.activeStreamId
            ? `https://i.ytimg.com/vi/${sub.activeStreamId}/hqdefault.jpg`
            : undefined),
      };
      if (sub.activeStreamStartedAt) {
        const ms = Date.now() - new Date(sub.activeStreamStartedAt).getTime();
        const hours = Math.floor(ms / 3_600_000);
        const minutes = Math.floor((ms % 3_600_000) / 60_000);
        snapshot.vodDuration =
          hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
      }
    }

    if (sub.streamSettings?.cleanup) {
      await deleteActiveMessage(client, sub);
      await updateStreamAlertState(sub.id, {
        lastLive: false,
        activeMessageId: null,
        activeStreamId: null,
        activeStreamStartedAt: null,
        streamSnapshot: null,
      });
      return;
    }

    await sendAlert(client, sub, 'offline', snapshot);
    await updateStreamAlertState(sub.id, {
      lastLive: false,
      activeMessageId: null,
      streamSnapshot: snapshot,
      activeStreamId: null,
      activeStreamStartedAt: null,
    });
    return;
  }

  // ── Still offline — no action ──────────────────────────────────────────
  if (!isLive && !wasLive) {
    await updateSubscriptionState(sub.id, { lastLive: false });
  }
}

export async function testStreamSubscription(
  client: Client,
  sub: NotifySubscription,
  messageType?: 'online' | 'offline',
) {
  const platform = sub.platform as 'twitch' | 'kick' | 'youtube';
  const lookupTarget = subscriptionLookupTarget(sub);
  const display = sub.displayName ?? sub.target;
  const state = await fetchState(platform, lookupTarget);
  const mode = messageType ?? 'online';

  if (mode === 'offline') {
    let snapshot =
      sub.streamSnapshot ??
      state.snapshot ?? {
        title: `${display} — offline preview`,
        login: sub.target,
        displayName: display,
      };
    if (platform === 'kick') {
      snapshot = kickOfflineSnapshot(snapshot, sub.activeStreamStartedAt ?? undefined);
    }
    await sendAlert(client, sub, 'offline', snapshot);
    await updateStreamAlertState(sub.id, { activeMessageId: null });
    return;
  }

  if (!state.live || !state.snapshot) {
    const label =
      platform === 'twitch' ? 'Twitch' : platform === 'youtube' ? 'YouTube' : 'Kick';
    throw new Error(
      `${label} channel is not live — use message_type:offline for an offline preview`,
    );
  }

  const messageId = await sendAlert(client, sub, 'online', state.snapshot);
  await updateStreamAlertState(sub.id, {
    lastLive: true,
    lastSeenId: state.streamId ?? sub.lastSeenId,
    activeMessageId: messageId,
    activeStreamId: state.streamId ?? null,
    activeStreamStartedAt: state.startedAt ?? new Date().toISOString(),
    streamSnapshot: state.snapshot,
  });
}
