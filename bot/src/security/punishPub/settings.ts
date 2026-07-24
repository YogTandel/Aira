import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import { punishPubFlags, punishPubSettings } from '@/db/schema';
import {
  DEFAULT_FLAG_AMOUNT,
  DEFAULT_PUNISHMENT,
  type PunishPubPunishment,
  isPunishPubPunishment,
} from './constants';

export type PunishPubSettings = {
  guildId: string;
  enabled: boolean;
  amountMax: number;
  punishment: PunishPubPunishment;
};

function normalize(
  row: typeof punishPubSettings.$inferSelect | undefined,
  guildId: string,
): PunishPubSettings {
  return {
    guildId,
    enabled: Boolean(row?.enabled),
    amountMax: row?.amountMax && row.amountMax > 0 ? row.amountMax : DEFAULT_FLAG_AMOUNT,
    punishment: isPunishPubPunishment(row?.punishment) ? row.punishment : DEFAULT_PUNISHMENT,
  };
}

export async function getPunishPubSettings(guildId: string): Promise<PunishPubSettings> {
  const rows = await db
    .select()
    .from(punishPubSettings)
    .where(eq(punishPubSettings.guildId, guildId))
    .limit(1);
  return normalize(rows[0], guildId);
}

export function isPunishPubEnabled(settings: PunishPubSettings): boolean {
  return settings.enabled;
}

export async function enablePunishPub(
  guildId: string,
  amountMax: number,
  punishment: PunishPubPunishment,
): Promise<PunishPubSettings> {
  const updatedAt = new Date().toISOString();
  await db
    .insert(punishPubSettings)
    .values({
      guildId,
      enabled: true,
      amountMax,
      punishment,
      updatedAt,
    })
    .onConflictDoUpdate({
      target: punishPubSettings.guildId,
      set: {
        enabled: true,
        amountMax,
        punishment,
        updatedAt,
      },
    });

  return getPunishPubSettings(guildId);
}

export async function disablePunishPub(guildId: string): Promise<void> {
  const updatedAt = new Date().toISOString();
  await db
    .insert(punishPubSettings)
    .values({
      guildId,
      enabled: false,
      amountMax: DEFAULT_FLAG_AMOUNT,
      punishment: DEFAULT_PUNISHMENT,
      updatedAt,
    })
    .onConflictDoUpdate({
      target: punishPubSettings.guildId,
      set: {
        enabled: false,
        updatedAt,
      },
    });
}

export async function clearGuildPunishPubFlags(guildId: string): Promise<void> {
  await db.delete(punishPubFlags).where(eq(punishPubFlags.guildId, guildId));
}

export async function getUserFlags(guildId: string, userId: string): Promise<number> {
  const rows = await db
    .select()
    .from(punishPubFlags)
    .where(and(eq(punishPubFlags.guildId, guildId), eq(punishPubFlags.userId, userId)))
    .limit(1);
  return rows[0]?.flags ?? 0;
}

export async function setUserFlags(guildId: string, userId: string, flags: number): Promise<void> {
  const updatedAt = new Date().toISOString();
  await db
    .insert(punishPubFlags)
    .values({ guildId, userId, flags, updatedAt })
    .onConflictDoUpdate({
      target: [punishPubFlags.guildId, punishPubFlags.userId],
      set: { flags, updatedAt },
    });
}

export async function clearUserFlags(guildId: string, userId: string): Promise<void> {
  await db
    .delete(punishPubFlags)
    .where(and(eq(punishPubFlags.guildId, guildId), eq(punishPubFlags.userId, userId)));
}
