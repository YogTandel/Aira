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
 * GET SINGLE
 */
export async function getWhitelist(guildId: string, targetId: string) {
  const [data] = await db
    .select()
    .from(whitelist)
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.targetId, targetId)))
    .limit(1);

  return data || null;
}

/**
 * UPSERT
 */
export async function upsertWhitelist(
  guildId: string,
  target: any, // user or role object
) {
  const existing = await getWhitelist(guildId, target.id);

  if (!existing) {
    await db.insert(whitelist).values({
      guildId,
      targetId: target.id,
      type: target.username ? 'user' : 'role',
      name: target.username || target.name,
    });
  }
}

/**
 * ADD ONLY SELECTED
 */
export async function addWhitelistCategories(guildId: string, target: any, keys: string[]) {
  await upsertWhitelist(guildId, target);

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
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.targetId, target.id)));
}

/**
 * REMOVE ONLY SELECTED
 */
export async function removeWhitelistCategories(guildId: string, targetId: string, keys: string[]) {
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
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.targetId, targetId)));
}

/**
 * ENABLE ALL
 */
export async function enableAllWhitelist(guildId: string, target: any) {
  await upsertWhitelist(guildId, target);

  const updates: any = {};

  for (const key in FIELD_MAP) {
    updates[FIELD_MAP[key]] = true;
  }

  await db
    .update(whitelist)
    .set({
      ...updates,
      all: true,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.targetId, target.id)));
}

/**
 * REMOVE ALL
 */
export async function removeAllWhitelist(guildId: string, targetId: string) {
  const updates: any = {};

  for (const key in FIELD_MAP) {
    updates[FIELD_MAP[key]] = false;
  }

  await db
    .update(whitelist)
    .set({
      ...updates,
      all: false,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(whitelist.guildId, guildId), eq(whitelist.targetId, targetId)));
}

/**
 * GET ALL (FOR VIEW)
 */
export async function getAllWhitelist(guildId: string) {
  return await db.select().from(whitelist).where(eq(whitelist.guildId, guildId));
}

export async function resetWhitelistGuild(guildId: string) {
  const rows = await db.select().from(whitelist).where(eq(whitelist.guildId, guildId));

  if (!rows.length) return 0;

  const updates: any = {};

  for (const key in FIELD_MAP) {
    updates[FIELD_MAP[key]] = false;
  }

  await db
    .update(whitelist)
    .set({
      ...updates,
      all: false,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(whitelist.guildId, guildId));

  return rows.length;
}
