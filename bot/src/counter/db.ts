import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import { memberCounters, type MemberCounterType } from '@/db/schema';

export type MemberCounterRow = {
  id: string;
  guildId: string;
  channelId: string;
  template: string;
  counterType: MemberCounterType;
};

export async function getGuildCounters(guildId: string): Promise<MemberCounterRow[]> {
  const rows = await db.select().from(memberCounters).where(eq(memberCounters.guildId, guildId));
  return rows as MemberCounterRow[];
}

export async function getAllCounters(): Promise<MemberCounterRow[]> {
  const rows = await db.select().from(memberCounters);
  return rows as MemberCounterRow[];
}

export async function upsertCounter(
  guildId: string,
  channelId: string,
  template: string,
  counterType: MemberCounterType,
): Promise<void> {
  const existing = await db
    .select({ id: memberCounters.id })
    .from(memberCounters)
    .where(and(eq(memberCounters.guildId, guildId), eq(memberCounters.channelId, channelId)))
    .limit(1);

  if (existing[0]) {
    await db
      .update(memberCounters)
      .set({ template, counterType })
      .where(eq(memberCounters.id, existing[0].id));
    return;
  }

  await db.insert(memberCounters).values({ guildId, channelId, template, counterType });
}

export async function deleteGuildCounters(guildId: string): Promise<number> {
  const rows = await db
    .select({ id: memberCounters.id })
    .from(memberCounters)
    .where(eq(memberCounters.guildId, guildId));

  if (!rows.length) return 0;

  await db.delete(memberCounters).where(eq(memberCounters.guildId, guildId));
  return rows.length;
}

export async function deleteCounterByChannel(guildId: string, channelId: string): Promise<boolean> {
  const rows = await db
    .select({ id: memberCounters.id })
    .from(memberCounters)
    .where(and(eq(memberCounters.guildId, guildId), eq(memberCounters.channelId, channelId)))
    .limit(1);

  if (!rows[0]) return false;

  await db.delete(memberCounters).where(eq(memberCounters.id, rows[0].id));
  return true;
}
