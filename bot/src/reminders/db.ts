import crypto from 'crypto';
import { and, asc, eq, lte } from 'drizzle-orm';

import { db } from '@/db';
import { reminders } from '@/db/schema';

export type ReminderRow = typeof reminders.$inferSelect;

export const MAX_REMINDERS_PER_USER = 25;

export function generateReminderId(): string {
  return crypto.randomBytes(5).toString('hex'); // 10-char code
}

export async function countUserReminders(userId: string): Promise<number> {
  const rows = await db.select({ id: reminders.id }).from(reminders).where(eq(reminders.userId, userId));
  return rows.length;
}

export async function createReminder(data: {
  userId: string;
  guildId: string | null;
  title: string;
  description: string;
  expiresAt: string;
}): Promise<ReminderRow> {
  const id = generateReminderId();

  await db.insert(reminders).values({
    id,
    userId: data.userId,
    guildId: data.guildId,
    title: data.title,
    description: data.description,
    expiresAt: data.expiresAt,
  });

  const [row] = await db.select().from(reminders).where(eq(reminders.id, id)).limit(1);
  return row!;
}

export async function listUserReminders(userId: string): Promise<ReminderRow[]> {
  return db
    .select()
    .from(reminders)
    .where(eq(reminders.userId, userId))
    .orderBy(asc(reminders.expiresAt));
}

export async function getUserReminder(userId: string, id: string): Promise<ReminderRow | undefined> {
  const [row] = await db
    .select()
    .from(reminders)
    .where(and(eq(reminders.userId, userId), eq(reminders.id, id)))
    .limit(1);
  return row;
}

export async function deleteUserReminder(userId: string, id: string): Promise<boolean> {
  const existing = await getUserReminder(userId, id);
  if (!existing) return false;

  await db.delete(reminders).where(and(eq(reminders.userId, userId), eq(reminders.id, id)));
  return true;
}

export async function deleteAllUserReminders(userId: string): Promise<number> {
  const rows = await listUserReminders(userId);
  if (!rows.length) return 0;

  await db.delete(reminders).where(eq(reminders.userId, userId));
  return rows.length;
}

export async function getExpiredReminders(nowIso: string): Promise<ReminderRow[]> {
  return db.select().from(reminders).where(lte(reminders.expiresAt, nowIso));
}

export async function deleteReminderById(id: string): Promise<void> {
  await db.delete(reminders).where(eq(reminders.id, id));
}
