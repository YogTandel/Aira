import { eq } from 'drizzle-orm';
import crypto from 'crypto';

import { db } from '@/db';
import { suggestionSettings, suggestions } from '@/db/schema';

export async function getSuggestionSettings(guildId: string) {
  const rows = await db
    .select()
    .from(suggestionSettings)
    .where(eq(suggestionSettings.guildId, guildId))
    .limit(1);

  return rows[0] ?? null;
}

export async function setSuggestionChannel(guildId: string, channelId: string) {
  await db
    .insert(suggestionSettings)
    .values({ guildId, channelId, enabled: true })
    .onConflictDoUpdate({
      target: suggestionSettings.guildId,
      set: { channelId, enabled: true, updatedAt: new Date().toISOString() },
    });
}

export async function setSuggestionEnabled(guildId: string, enabled: boolean) {
  await db
    .insert(suggestionSettings)
    .values({ guildId, enabled })
    .onConflictDoUpdate({
      target: suggestionSettings.guildId,
      set: { enabled, updatedAt: new Date().toISOString() },
    });
}

export function generateSuggestionCode(): string {
  return crypto.randomBytes(6).toString('hex').slice(0, 12);
}

export async function createSuggestion(data: {
  id: string;
  guildId: string;
  authorId: string;
  messageId: string;
  threadId?: string | null;
}) {
  await db.insert(suggestions).values(data);
}

export async function getSuggestionByCode(guildId: string, id: string) {
  const rows = await db
    .select()
    .from(suggestions)
    .where(eq(suggestions.id, id))
    .limit(1);

  const row = rows[0];
  if (!row || row.guildId !== guildId) return null;
  return row;
}

export async function markSuggestionReplied(id: string) {
  await db.update(suggestions).set({ replied: true }).where(eq(suggestions.id, id));
}

export async function deleteSuggestion(id: string) {
  await db.delete(suggestions).where(eq(suggestions.id, id));
}
