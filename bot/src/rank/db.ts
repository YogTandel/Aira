import { and, desc, eq } from 'drizzle-orm';

import { db } from '@/db';
import { rankGuildSettings, rankUsers } from '@/db/schema';

export type RankGuildSettings = {
  guildId: string;
  enabled: boolean;
  announceEnabled: boolean;
  announceChannelId: string | null;
  message: string | null;
  ignoreChannels: string[];
  levelRoles: Record<string, string>;
  xpCooldownMs: number;
};

export type RankUserRow = typeof rankUsers.$inferSelect;

const DEFAULTS: Omit<RankGuildSettings, 'guildId'> = {
  // Leveling must be opted into per-server via `/rank config enabled:true` — it should
  // never silently start granting XP in a guild that never set it up.
  enabled: false,
  announceEnabled: true,
  announceChannelId: null,
  message: null,
  ignoreChannels: [],
  levelRoles: {},
  xpCooldownMs: 60_000,
};

function parseSettingsRow(
  row: typeof rankGuildSettings.$inferSelect | undefined,
  guildId: string,
): RankGuildSettings {
  if (!row) return { ...DEFAULTS, guildId };
  return {
    guildId,
    enabled: row.enabled,
    announceEnabled: row.announceEnabled,
    announceChannelId: row.announceChannelId,
    message: row.message,
    ignoreChannels: row.ignoreChannels ?? [],
    levelRoles: row.levelRoles ?? {},
    xpCooldownMs: row.xpCooldownMs,
  };
}

export async function getGuildSettings(guildId: string): Promise<RankGuildSettings> {
  const [row] = await db
    .select()
    .from(rankGuildSettings)
    .where(eq(rankGuildSettings.guildId, guildId))
    .limit(1);
  return parseSettingsRow(row, guildId);
}

export async function setGuildSettings(
  guildId: string,
  updates: Partial<Omit<RankGuildSettings, 'guildId'>>,
): Promise<RankGuildSettings> {
  const current = await getGuildSettings(guildId);
  const merged = { ...current, ...updates };
  const now = new Date().toISOString();

  await db
    .insert(rankGuildSettings)
    .values({
      guildId,
      enabled: merged.enabled,
      announceEnabled: merged.announceEnabled,
      announceChannelId: merged.announceChannelId,
      message: merged.message,
      ignoreChannels: merged.ignoreChannels,
      levelRoles: merged.levelRoles,
      xpCooldownMs: merged.xpCooldownMs,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: rankGuildSettings.guildId,
      set: {
        enabled: merged.enabled,
        announceEnabled: merged.announceEnabled,
        announceChannelId: merged.announceChannelId,
        message: merged.message,
        ignoreChannels: merged.ignoreChannels,
        levelRoles: merged.levelRoles,
        xpCooldownMs: merged.xpCooldownMs,
        updatedAt: now,
      },
    });

  return merged;
}

export async function upsertLevelRole(guildId: string, level: number, roleId: string): Promise<void> {
  const settings = await getGuildSettings(guildId);
  const levelRoles = { ...settings.levelRoles, [String(level)]: roleId };
  await setGuildSettings(guildId, { levelRoles });
}

export async function removeLevelRole(guildId: string, roleId: string): Promise<boolean> {
  const settings = await getGuildSettings(guildId);
  const entry = Object.entries(settings.levelRoles).find(([, id]) => id === roleId);
  if (!entry) return false;

  const levelRoles = { ...settings.levelRoles };
  delete levelRoles[entry[0]];
  await setGuildSettings(guildId, { levelRoles });
  return true;
}

export async function listLevelRoles(guildId: string): Promise<Array<{ level: number; roleId: string }>> {
  const settings = await getGuildSettings(guildId);
  return Object.entries(settings.levelRoles)
    .map(([level, roleId]) => ({ level: Number(level), roleId }))
    .sort((a, b) => a.level - b.level);
}

async function ensureUser(guildId: string, userId: string): Promise<RankUserRow> {
  const existing = await db
    .select()
    .from(rankUsers)
    .where(and(eq(rankUsers.guildId, guildId), eq(rankUsers.userId, userId)))
    .limit(1);

  if (existing[0]) return existing[0];

  await db.insert(rankUsers).values({ guildId, userId }).onConflictDoNothing();

  const created = await db
    .select()
    .from(rankUsers)
    .where(and(eq(rankUsers.guildId, guildId), eq(rankUsers.userId, userId)))
    .limit(1);

  return created[0]!;
}

export async function getUserRank(guildId: string, userId: string): Promise<RankUserRow> {
  return ensureUser(guildId, userId);
}

export async function saveUserRank(
  guildId: string,
  userId: string,
  updates: Partial<Pick<RankUserRow, 'xp' | 'xpTotal' | 'level' | 'lastXpAt'>>,
): Promise<void> {
  const row = await ensureUser(guildId, userId);
  await db
    .update(rankUsers)
    .set({ ...updates, updatedAt: new Date().toISOString() })
    .where(eq(rankUsers.id, row.id));
}

export async function getLeaderboard(guildId: string, limit = 10): Promise<RankUserRow[]> {
  return db
    .select()
    .from(rankUsers)
    .where(eq(rankUsers.guildId, guildId))
    .orderBy(desc(rankUsers.xpTotal))
    .limit(limit);
}

export async function resetUser(guildId: string, userId: string): Promise<void> {
  await db.delete(rankUsers).where(and(eq(rankUsers.guildId, guildId), eq(rankUsers.userId, userId)));
}

export async function resetGuild(guildId: string): Promise<number> {
  const rows = await db.select({ id: rankUsers.id }).from(rankUsers).where(eq(rankUsers.guildId, guildId));
  await db.delete(rankUsers).where(eq(rankUsers.guildId, guildId));
  return rows.length;
}
