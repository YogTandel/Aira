import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { scamShieldSettings } from '@/db/schema';
import {
  DEFAULT_HASH_DISTANCE,
  DEFAULT_TIMEOUT_MS,
  type ScamAction,
  type ScamFlagging,
} from './constants';

export type ScamSettings = {
  guildId: string;
  logChannelId: string | null;
  action: ScamAction;
  flagging: ScamFlagging;
  timeoutMs: number;
  hashDistance: number;
};

function normalize(row: typeof scamShieldSettings.$inferSelect | undefined, guildId: string): ScamSettings {
  return {
    guildId,
    logChannelId: row?.logChannelId ?? null,
    action: (row?.action as ScamAction) === 'timeout' ? 'timeout' : 'softban',
    flagging: (row?.flagging as ScamFlagging) === 'hash_only' ? 'hash_only' : 'hash_ocr',
    timeoutMs: row?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    hashDistance: row?.hashDistance ?? DEFAULT_HASH_DISTANCE,
  };
}

export async function getScamSettings(guildId: string): Promise<ScamSettings> {
  const rows = await db
    .select()
    .from(scamShieldSettings)
    .where(eq(scamShieldSettings.guildId, guildId))
    .limit(1);
  return normalize(rows[0], guildId);
}

export function isScamShieldEnabled(settings: ScamSettings): boolean {
  return Boolean(settings.logChannelId);
}

export async function upsertScamSettings(
  guildId: string,
  patch: Partial<{
    logChannelId: string | null;
    action: ScamAction;
    flagging: ScamFlagging;
    timeoutMs: number;
    hashDistance: number;
  }>,
): Promise<ScamSettings> {
  const current = await getScamSettings(guildId);
  const next = {
    logChannelId: patch.logChannelId !== undefined ? patch.logChannelId : current.logChannelId,
    action: patch.action ?? current.action,
    flagging: patch.flagging ?? current.flagging,
    timeoutMs: patch.timeoutMs ?? current.timeoutMs,
    hashDistance: patch.hashDistance ?? current.hashDistance,
    updatedAt: new Date().toISOString(),
  };

  await db
    .insert(scamShieldSettings)
    .values({
      guildId,
      ...next,
    })
    .onConflictDoUpdate({
      target: scamShieldSettings.guildId,
      set: next,
    });

  return getScamSettings(guildId);
}
