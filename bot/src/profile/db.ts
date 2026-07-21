import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import { userProfiles } from '@/db/schema';

export type UserProfile = typeof userProfiles.$inferSelect;

export async function getProfile(guildId: string, userId: string): Promise<UserProfile | null> {
  const rows = await db
    .select()
    .from(userProfiles)
    .where(and(eq(userProfiles.guildId, guildId), eq(userProfiles.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

async function upsertProfile(
  guildId: string,
  userId: string,
  updates: Partial<
    Pick<
      UserProfile,
      'age' | 'description' | 'gender' | 'pronoun' | 'birthdayDay' | 'birthdayMonth' | 'birthdayYear'
    >
  >,
): Promise<void> {
  const now = new Date().toISOString();

  await db
    .insert(userProfiles)
    .values({ guildId, userId, ...updates, updatedAt: now })
    .onConflictDoUpdate({
      target: [userProfiles.guildId, userProfiles.userId],
      set: { ...updates, updatedAt: now },
    });
}

export async function setAge(guildId: string, userId: string, age: number): Promise<void> {
  await upsertProfile(guildId, userId, { age });
}

export async function setDescription(
  guildId: string,
  userId: string,
  description: string,
): Promise<void> {
  await upsertProfile(guildId, userId, { description });
}

export async function setGender(guildId: string, userId: string, gender: string): Promise<void> {
  await upsertProfile(guildId, userId, { gender });
}

export async function setPronoun(guildId: string, userId: string, pronoun: string): Promise<void> {
  await upsertProfile(guildId, userId, { pronoun });
}

export async function setBirthday(
  guildId: string,
  userId: string,
  day: number,
  month: number,
  year: number | null,
): Promise<void> {
  await upsertProfile(guildId, userId, {
    birthdayDay: day,
    birthdayMonth: month,
    birthdayYear: year,
  });
}
