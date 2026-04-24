import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { whitelist } from '@/db/schema';

/**
 * 🔥 UI KEY (snake_case) → DB FIELD (camelCase)
 */
export const FIELD_MAP: Record<string, keyof typeof whitelist.$inferInsert> = {
  ban: 'ban',
  unban: 'unban',
  kick: 'kick',
  prune: 'prune',
  bot_add: 'botAdd',
  channel: 'channel',
  role: 'role',
  role_members: 'roleMembers',
  mention: 'mention',
  webhook: 'webhook',
  emoji_sticker: 'emojiSticker',
  event: 'event',
  server: 'server',
};

/**
 * GET
 */
export async function getWhitelist(guildId: string, userId: string) {
  const [data] = await db
    .select()
    .from(whitelist)
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.userId, userId)))
    .limit(1);

  return data || null;
}

/**
 * UPSERT
 */
export async function upsertWhitelist(guildId: string, userId: string) {
  const existing = await getWhitelist(guildId, userId);

  if (!existing) {
    await db.insert(whitelist).values({
      guildId,
      userId,
    });
  }
}

/**
 * ADD ONLY SELECTED
 */
export async function addWhitelistCategories(guildId: string, userId: string, keys: string[]) {
  await upsertWhitelist(guildId, userId);

  const updates: any = {};

  for (const key of keys) {
    const dbField = FIELD_MAP[key];
    if (!dbField) continue;

    updates[dbField] = true;
  }

  await db
    .update(whitelist)
    .set({
      ...updates,
      all: false,
      updatedAt: new Date(),
    })
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.userId, userId)));
}

/**
 * REMOVE ONLY SELECTED
 */
export async function removeWhitelistCategories(guildId: string, userId: string, keys: string[]) {
  const updates: any = {};

  for (const key of keys) {
    const dbField = FIELD_MAP[key];
    if (!dbField) continue;

    updates[dbField] = false;
  }

  if (Object.keys(updates).length === 0) return;

  await db
    .update(whitelist)
    .set({
      ...updates,
      all: false,
      updatedAt: new Date(),
    })
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.userId, userId)));
}

/**
 * ENABLE ALL
 */
export async function enableAllWhitelist(guildId: string, userId: string) {
  await upsertWhitelist(guildId, userId);

  const updates: any = {};
  for (const key in FIELD_MAP) {
    updates[FIELD_MAP[key]] = true;
  }

  await db
    .update(whitelist)
    .set({
      ...updates,
      all: true,
      updatedAt: new Date(),
    })
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.userId, userId)));
}

/**
 * REMOVE ALL
 */
export async function removeAllWhitelist(guildId: string, userId: string) {
  const updates: any = {};
  for (const key in FIELD_MAP) {
    updates[FIELD_MAP[key]] = false;
  }

  await db
    .update(whitelist)
    .set({
      ...updates,
      all: false,
      updatedAt: new Date(),
    })
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.userId, userId)));
}
