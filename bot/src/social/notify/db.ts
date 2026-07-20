import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import {
  socialNotifySubscriptions,
  type SocialNotifyEvents,
  type SocialStreamSettings,
  type SocialStreamSnapshot,
} from '@/db/schema';
import { socialNotifyConfig } from '@/social/embed/config';

export type NotifyPlatform = 'youtube' | 'twitch' | 'kick' | 'x' | 'instagram';

export type NotifySubscription = typeof socialNotifySubscriptions.$inferSelect;

const YOUTUBE_CHANNEL_ID_RE = /^UC[\w-]{22}$/i;

/** YouTube channel IDs are case-sensitive in the API — do not lowercase them. */
export function normalizeStoredTarget(platform: NotifyPlatform, target: string): string {
  const trimmed = target.trim();
  if (platform === 'youtube' && YOUTUBE_CHANNEL_ID_RE.test(trimmed)) {
    return trimmed;
  }
  return trimmed.toLowerCase();
}

export function subscriptionTargetMatches(
  platform: NotifyPlatform,
  stored: string,
  input: string,
): boolean {
  const a = platform === 'youtube' ? stored.toLowerCase() : stored;
  const b = input.trim().toLowerCase();
  return a === b;
}

export const DEFAULT_EVENTS: Record<NotifyPlatform, SocialNotifyEvents> = {
  youtube: { live: true, premiere: true, upload: true, short: true },
  twitch: { live: true },
  kick: { live: true },
  x: { tweet: true },
  instagram: { post: true },
};

export async function countGuildSubscriptions(guildId: string): Promise<number> {
  const rows = await db
    .select({ id: socialNotifySubscriptions.id })
    .from(socialNotifySubscriptions)
    .where(
      and(
        eq(socialNotifySubscriptions.guildId, guildId),
        eq(socialNotifySubscriptions.enabled, true),
      ),
    );
  return rows.length;
}

export function subscriptionLookupTarget(sub: NotifySubscription): string {
  if (sub.platform === 'youtube' && sub.platformId) return sub.platformId;
  return sub.target;
}

export async function addSubscription(input: {
  guildId: string;
  channelId: string;
  platform: NotifyPlatform;
  target: string;
  platformId?: string;
  displayName?: string;
  avatarUrl?: string;
  events?: SocialNotifyEvents;
  streamSettings?: SocialStreamSettings;
  createdBy: string;
  lastSeenId?: string | null;
}) {
  const now = new Date().toISOString();
  const events = input.events ?? DEFAULT_EVENTS[input.platform];

  await db
    .insert(socialNotifySubscriptions)
    .values({
      guildId: input.guildId,
      channelId: input.channelId,
      platform: input.platform,
      target: normalizeStoredTarget(input.platform, input.target),
      platformId: input.platformId,
      displayName: input.displayName,
      avatarUrl: input.avatarUrl,
      events,
      streamSettings: input.streamSettings,
      lastSeenId: input.lastSeenId ?? null,
      enabled: true,
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        socialNotifySubscriptions.guildId,
        socialNotifySubscriptions.platform,
        socialNotifySubscriptions.target,
        socialNotifySubscriptions.channelId,
      ],
      set: {
        events,
        platformId: input.platformId,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        ...(input.lastSeenId !== undefined ? { lastSeenId: input.lastSeenId } : {}),
        ...(input.streamSettings !== undefined ? { streamSettings: input.streamSettings } : {}),
        enabled: true,
        updatedAt: now,
      },
    });
}

export async function updateSubscriptionMeta(
  id: string,
  meta: {
    platformId?: string;
    displayName?: string;
    avatarUrl?: string;
  },
) {
  const now = new Date().toISOString();
  await db
    .update(socialNotifySubscriptions)
    .set({
      ...(meta.platformId !== undefined ? { platformId: meta.platformId } : {}),
      ...(meta.displayName !== undefined ? { displayName: meta.displayName } : {}),
      ...(meta.avatarUrl !== undefined ? { avatarUrl: meta.avatarUrl } : {}),
      updatedAt: now,
    })
    .where(eq(socialNotifySubscriptions.id, id));
}

export async function removeSubscription(
  guildId: string,
  platform: NotifyPlatform,
  target: string,
  channelId?: string,
): Promise<number> {
  const existing = await listGuildSubscriptions(guildId);
  const toRemove = existing.filter(
    (sub) =>
      sub.platform === platform &&
      subscriptionTargetMatches(platform, sub.target, target) &&
      (!channelId || sub.channelId === channelId),
  );

  for (const sub of toRemove) {
    await db
      .delete(socialNotifySubscriptions)
      .where(eq(socialNotifySubscriptions.id, sub.id));
  }

  return toRemove.length;
}

export async function listGuildSubscriptions(guildId: string) {
  return db
    .select()
    .from(socialNotifySubscriptions)
    .where(eq(socialNotifySubscriptions.guildId, guildId));
}

export async function listEnabledSubscriptions() {
  return db
    .select()
    .from(socialNotifySubscriptions)
    .where(eq(socialNotifySubscriptions.enabled, true));
}

export async function updateSubscriptionState(
  id: string,
  patch: { lastSeenId?: string | null; lastLive?: boolean },
) {
  const now = new Date().toISOString();
  await db
    .update(socialNotifySubscriptions)
    .set({
      ...(patch.lastSeenId !== undefined ? { lastSeenId: patch.lastSeenId } : {}),
      ...(patch.lastLive !== undefined ? { lastLive: patch.lastLive } : {}),
      updatedAt: now,
    })
    .where(eq(socialNotifySubscriptions.id, id));
}

export async function updateStreamAlertState(
  id: string,
  patch: {
    lastLive?: boolean;
    lastSeenId?: string | null;
    activeMessageId?: string | null;
    activeStreamId?: string | null;
    activeStreamStartedAt?: string | null;
    streamSnapshot?: SocialStreamSnapshot | null;
    streamSettings?: SocialStreamSettings | null;
  },
) {
  const now = new Date().toISOString();
  await db
    .update(socialNotifySubscriptions)
    .set({
      ...(patch.lastLive !== undefined ? { lastLive: patch.lastLive } : {}),
      ...(patch.lastSeenId !== undefined ? { lastSeenId: patch.lastSeenId } : {}),
      ...(patch.activeMessageId !== undefined ? { activeMessageId: patch.activeMessageId } : {}),
      ...(patch.activeStreamId !== undefined ? { activeStreamId: patch.activeStreamId } : {}),
      ...(patch.activeStreamStartedAt !== undefined
        ? { activeStreamStartedAt: patch.activeStreamStartedAt }
        : {}),
      ...(patch.streamSnapshot !== undefined ? { streamSnapshot: patch.streamSnapshot } : {}),
      ...(patch.streamSettings !== undefined ? { streamSettings: patch.streamSettings } : {}),
      updatedAt: now,
    })
    .where(eq(socialNotifySubscriptions.id, id));
}

export async function updateStreamSettings(
  guildId: string,
  platform: NotifyPlatform,
  target: string,
  channelId: string,
  settings: SocialStreamSettings,
): Promise<boolean> {
  const subs = await listGuildSubscriptions(guildId);
  const sub = subs.find(
    (s) =>
      s.platform === platform &&
      subscriptionTargetMatches(platform, s.target, target) &&
      s.channelId === channelId &&
      s.enabled,
  );
  if (!sub) return false;

  const merged = { ...(sub.streamSettings ?? {}), ...settings };
  await updateStreamAlertState(sub.id, { streamSettings: merged });
  return true;
}

export function isStreamPlatform(platform: NotifyPlatform): platform is 'twitch' | 'kick' | 'youtube' {
  return platform === 'twitch' || platform === 'kick' || platform === 'youtube';
}

export function canAddMore(guildId: string, current: number): boolean {
  return current < socialNotifyConfig.maxPerGuild;
}
