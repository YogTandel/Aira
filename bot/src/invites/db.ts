import { and, desc, eq, sql } from 'drizzle-orm';

import { db } from '@/db';
import { inviteStats } from '@/db/schema';

export type InviteStatRow = {
  regular: number;
  bonus: number;
  leaves: number;
  invitedBy: string | null;
  inviteCode: string | null;
};

export function totalInvites(row: InviteStatRow): number {
  return Math.max(0, row.regular + row.bonus - row.leaves);
}

export async function ensureInviteStat(guildId: string, userId: string) {
  const existing = await db
    .select()
    .from(inviteStats)
    .where(and(eq(inviteStats.guildId, guildId), eq(inviteStats.userId, userId)))
    .limit(1);

  if (existing[0]) return existing[0];

  await db.insert(inviteStats).values({ guildId, userId });
  const created = await db
    .select()
    .from(inviteStats)
    .where(and(eq(inviteStats.guildId, guildId), eq(inviteStats.userId, userId)))
    .limit(1);

  return created[0]!;
}

export async function getInviteStat(guildId: string, userId: string): Promise<InviteStatRow> {
  const row = await ensureInviteStat(guildId, userId);
  return {
    regular: row.regular,
    bonus: row.bonus,
    leaves: row.leaves,
    invitedBy: row.invitedBy,
    inviteCode: row.inviteCode,
  };
}

export async function creditInviter(guildId: string, inviterId: string, inviteCode: string) {
  const row = await ensureInviteStat(guildId, inviterId);
  await db
    .update(inviteStats)
    .set({
      regular: row.regular + 1,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(inviteStats.guildId, guildId), eq(inviteStats.userId, inviterId)));
}

export async function setJoinerAttribution(
  guildId: string,
  userId: string,
  inviterId: string,
  inviteCode: string,
) {
  await ensureInviteStat(guildId, userId);
  await db
    .update(inviteStats)
    .set({
      invitedBy: inviterId,
      inviteCode,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(inviteStats.guildId, guildId), eq(inviteStats.userId, userId)));
}

export async function handleMemberLeave(guildId: string, userId: string) {
  const joiner = await db
    .select()
    .from(inviteStats)
    .where(and(eq(inviteStats.guildId, guildId), eq(inviteStats.userId, userId)))
    .limit(1);

  const inviterId = joiner[0]?.invitedBy;
  if (!inviterId) return;

  const inviter = await ensureInviteStat(guildId, inviterId);
  await db
    .update(inviteStats)
    .set({
      leaves: inviter.leaves + 1,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(inviteStats.guildId, guildId), eq(inviteStats.userId, inviterId)));
}

export async function addBonusInvites(guildId: string, userId: string, amount: number) {
  const row = await ensureInviteStat(guildId, userId);
  await db
    .update(inviteStats)
    .set({
      bonus: row.bonus + amount,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(inviteStats.guildId, guildId), eq(inviteStats.userId, userId)));
}

export async function removeInvites(guildId: string, userId: string, amount: number) {
  const row = await ensureInviteStat(guildId, userId);
  await db
    .update(inviteStats)
    .set({
      bonus: Math.max(0, row.bonus - amount),
      regular: Math.max(0, row.regular - amount),
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(inviteStats.guildId, guildId), eq(inviteStats.userId, userId)));
}

export async function resetGuildInvites(guildId: string): Promise<number> {
  const rows = await db
    .select({ id: inviteStats.id })
    .from(inviteStats)
    .where(eq(inviteStats.guildId, guildId));

  await db.delete(inviteStats).where(eq(inviteStats.guildId, guildId));
  return rows.length;
}

export async function getLeaderboard(guildId: string, limit = 10) {
  const rows = await db
    .select()
    .from(inviteStats)
    .where(eq(inviteStats.guildId, guildId))
    .orderBy(desc(sql`${inviteStats.regular} + ${inviteStats.bonus} - ${inviteStats.leaves}`))
    .limit(limit);

  return rows;
}

export async function getEffectiveInviteCount(guildId: string, userId: string): Promise<number> {
  const row = await getInviteStat(guildId, userId);
  return totalInvites(row);
}
