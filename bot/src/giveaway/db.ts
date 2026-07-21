import { and, eq, lte } from 'drizzle-orm';

import { db } from '@/db';
import { giveaways, type GiveawayRequirementType } from '@/db/schema';

export type GiveawayRow = typeof giveaways.$inferSelect;

export async function createGiveaway(data: {
  messageId: string;
  guildId: string;
  channelId: string;
  prize: string;
  hostedBy: string;
  winnerCount: number;
  expiresAt: string;
  embedImageUrl?: string | null;
  requirementType?: GiveawayRequirementType;
  requirementValue?: string | null;
}) {
  await db.insert(giveaways).values({
    messageId: data.messageId,
    guildId: data.guildId,
    channelId: data.channelId,
    prize: data.prize,
    hostedBy: data.hostedBy,
    winnerCount: data.winnerCount,
    entries: [],
    winners: [],
    ended: false,
    expiresAt: data.expiresAt,
    embedImageUrl: data.embedImageUrl ?? null,
    requirementType: data.requirementType ?? 'none',
    requirementValue: data.requirementValue ?? null,
  });
}

export async function getGiveaway(messageId: string): Promise<GiveawayRow | null> {
  const rows = await db.select().from(giveaways).where(eq(giveaways.messageId, messageId)).limit(1);
  return rows[0] ?? null;
}

export async function getActiveGiveaways(): Promise<GiveawayRow[]> {
  return db.select().from(giveaways).where(eq(giveaways.ended, false));
}

export async function getExpiredGiveaways(nowIso: string): Promise<GiveawayRow[]> {
  return db
    .select()
    .from(giveaways)
    .where(and(eq(giveaways.ended, false), lte(giveaways.expiresAt, nowIso)));
}

export async function getGuildGiveaways(guildId: string): Promise<GiveawayRow[]> {
  return db.select().from(giveaways).where(eq(giveaways.guildId, guildId));
}

export async function addEntry(messageId: string, userId: string): Promise<string[]> {
  const gw = await getGiveaway(messageId);
  if (!gw || gw.ended) return gw?.entries ?? [];

  if (gw.entries.includes(userId)) return gw.entries;

  const entries = [...gw.entries, userId];
  await db.update(giveaways).set({ entries }).where(eq(giveaways.messageId, messageId));
  return entries;
}

export async function removeEntry(messageId: string, userId: string): Promise<string[]> {
  const gw = await getGiveaway(messageId);
  if (!gw) return [];

  const entries = gw.entries.filter((id) => id !== userId);
  await db.update(giveaways).set({ entries }).where(eq(giveaways.messageId, messageId));
  return entries;
}

export async function finishGiveaway(messageId: string, winners: string[]) {
  await db
    .update(giveaways)
    .set({ ended: true, winners })
    .where(eq(giveaways.messageId, messageId));
}

export async function deleteGiveaway(messageId: string) {
  await db.delete(giveaways).where(eq(giveaways.messageId, messageId));
}
