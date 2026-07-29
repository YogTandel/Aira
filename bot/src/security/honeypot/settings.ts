import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { honeypotSettings } from '@/db/schema';
import { normalizeHoneypotAction, type HoneypotAction } from './constants';

export type HoneypotSettings = {
  guildId: string;
  enabled: boolean;
  channelId: string | null;
  logChannelId: string | null;
  action: HoneypotAction;
  messageId: string | null;
  lastTriggeredAt: number;
  triggerCount: number;
};

function normalize(
  row: typeof honeypotSettings.$inferSelect | undefined,
  guildId: string,
): HoneypotSettings {
  return {
    guildId,
    enabled: row?.enabled ?? false,
    channelId: row?.channelId ?? null,
    logChannelId: row?.logChannelId ?? null,
    action: normalizeHoneypotAction(row?.action),
    messageId: row?.messageId ?? null,
    lastTriggeredAt: row?.lastTriggeredAt ?? 0,
    triggerCount: row?.triggerCount ?? 0,
  };
}

export async function getHoneypotSettings(guildId: string): Promise<HoneypotSettings> {
  const rows = await db
    .select()
    .from(honeypotSettings)
    .where(eq(honeypotSettings.guildId, guildId))
    .limit(1);
  return normalize(rows[0], guildId);
}

export async function upsertHoneypotSettings(
  guildId: string,
  patch: Partial<{
    enabled: boolean;
    channelId: string | null;
    logChannelId: string | null;
    action: HoneypotAction;
    messageId: string | null;
    lastTriggeredAt: number;
    triggerCount: number;
  }>,
): Promise<HoneypotSettings> {
  const current = await getHoneypotSettings(guildId);
  const next = {
    enabled: patch.enabled ?? current.enabled,
    channelId: patch.channelId !== undefined ? patch.channelId : current.channelId,
    logChannelId: patch.logChannelId !== undefined ? patch.logChannelId : current.logChannelId,
    action: patch.action ?? current.action,
    messageId: patch.messageId !== undefined ? patch.messageId : current.messageId,
    lastTriggeredAt: patch.lastTriggeredAt ?? current.lastTriggeredAt,
    triggerCount: patch.triggerCount ?? current.triggerCount,
    updatedAt: new Date().toISOString(),
  };

  await db
    .insert(honeypotSettings)
    .values({ guildId, ...next })
    .onConflictDoUpdate({
      target: honeypotSettings.guildId,
      set: next,
    });

  return getHoneypotSettings(guildId);
}
