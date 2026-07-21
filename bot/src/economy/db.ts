import { and, desc, eq, sql } from 'drizzle-orm';

import { db } from '@/db';
import { economyGuildSettings, economyOwnedRoles, economyShopRoles, economyUsers } from '@/db/schema';

export type EconomyGuildSettings = {
  guildId: string;
  disabled: boolean;
  dailyAmount: number;
  dailyCooldownMs: number;
  weeklyAmount: number;
  weeklyCooldownMs: number;
  monthlyAmount: number;
  monthlyCooldownMs: number;
  workCooldownMs: number;
  robCooldownMs: number;
  logChannelId: string | null;
};

export type EconomyUserRow = typeof economyUsers.$inferSelect;
export type EconomyShopRoleRow = typeof economyShopRoles.$inferSelect;

const DEFAULTS: EconomyGuildSettings = {
  guildId: '',
  disabled: false,
  dailyAmount: 500,
  dailyCooldownMs: 86_400_000,
  weeklyAmount: 1000,
  weeklyCooldownMs: 604_800_000,
  monthlyAmount: 5000,
  monthlyCooldownMs: 2_592_000_000,
  workCooldownMs: 3_600_000,
  robCooldownMs: 3_000_000,
  logChannelId: null,
};

function parseSettingsRow(
  row: typeof economyGuildSettings.$inferSelect | undefined,
  guildId: string,
): EconomyGuildSettings {
  if (!row) return { ...DEFAULTS, guildId };
  return {
    guildId,
    disabled: row.disabled,
    dailyAmount: row.dailyAmount,
    dailyCooldownMs: row.dailyCooldownMs,
    weeklyAmount: row.weeklyAmount,
    weeklyCooldownMs: row.weeklyCooldownMs,
    monthlyAmount: row.monthlyAmount,
    monthlyCooldownMs: row.monthlyCooldownMs,
    workCooldownMs: row.workCooldownMs,
    robCooldownMs: row.robCooldownMs,
    logChannelId: row.logChannelId,
  };
}

export async function getGuildSettings(guildId: string): Promise<EconomyGuildSettings> {
  const [row] = await db
    .select()
    .from(economyGuildSettings)
    .where(eq(economyGuildSettings.guildId, guildId))
    .limit(1);
  return parseSettingsRow(row, guildId);
}

export async function setGuildSettings(
  guildId: string,
  updates: Partial<Omit<EconomyGuildSettings, 'guildId'>>,
): Promise<EconomyGuildSettings> {
  const current = await getGuildSettings(guildId);
  const merged = { ...current, ...updates };
  const now = new Date().toISOString();

  await db
    .insert(economyGuildSettings)
    .values({
      guildId,
      disabled: merged.disabled,
      dailyAmount: merged.dailyAmount,
      dailyCooldownMs: merged.dailyCooldownMs,
      weeklyAmount: merged.weeklyAmount,
      weeklyCooldownMs: merged.weeklyCooldownMs,
      monthlyAmount: merged.monthlyAmount,
      monthlyCooldownMs: merged.monthlyCooldownMs,
      workCooldownMs: merged.workCooldownMs,
      robCooldownMs: merged.robCooldownMs,
      logChannelId: merged.logChannelId,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: economyGuildSettings.guildId,
      set: {
        disabled: merged.disabled,
        dailyAmount: merged.dailyAmount,
        dailyCooldownMs: merged.dailyCooldownMs,
        weeklyAmount: merged.weeklyAmount,
        weeklyCooldownMs: merged.weeklyCooldownMs,
        monthlyAmount: merged.monthlyAmount,
        monthlyCooldownMs: merged.monthlyCooldownMs,
        workCooldownMs: merged.workCooldownMs,
        robCooldownMs: merged.robCooldownMs,
        logChannelId: merged.logChannelId,
        updatedAt: now,
      },
    });

  return merged;
}

async function ensureUser(guildId: string, userId: string): Promise<EconomyUserRow> {
  const existing = await db
    .select()
    .from(economyUsers)
    .where(and(eq(economyUsers.guildId, guildId), eq(economyUsers.userId, userId)))
    .limit(1);

  if (existing[0]) return existing[0];

  await db.insert(economyUsers).values({ guildId, userId }).onConflictDoNothing();

  const created = await db
    .select()
    .from(economyUsers)
    .where(and(eq(economyUsers.guildId, guildId), eq(economyUsers.userId, userId)))
    .limit(1);

  return created[0]!;
}

export async function getBalance(guildId: string, userId: string): Promise<EconomyUserRow> {
  return ensureUser(guildId, userId);
}

export async function addMoney(guildId: string, userId: string, amount: number): Promise<void> {
  const row = await ensureUser(guildId, userId);
  await db
    .update(economyUsers)
    .set({ money: Math.max(0, row.money + amount), updatedAt: new Date().toISOString() })
    .where(eq(economyUsers.id, row.id));
}

export async function subMoney(guildId: string, userId: string, amount: number): Promise<void> {
  const row = await ensureUser(guildId, userId);
  await db
    .update(economyUsers)
    .set({ money: Math.max(0, row.money - amount), updatedAt: new Date().toISOString() })
    .where(eq(economyUsers.id, row.id));
}

export async function addBank(guildId: string, userId: string, amount: number): Promise<void> {
  const row = await ensureUser(guildId, userId);
  await db
    .update(economyUsers)
    .set({ bank: Math.max(0, row.bank + amount), updatedAt: new Date().toISOString() })
    .where(eq(economyUsers.id, row.id));
}

export async function subBank(guildId: string, userId: string, amount: number): Promise<void> {
  const row = await ensureUser(guildId, userId);
  await db
    .update(economyUsers)
    .set({ bank: Math.max(0, row.bank - amount), updatedAt: new Date().toISOString() })
    .where(eq(economyUsers.id, row.id));
}

export type CooldownType = 'daily' | 'weekly' | 'monthly' | 'work' | 'rob';

const COOLDOWN_COLUMN: Record<CooldownType, keyof EconomyUserRow> = {
  daily: 'lastDaily',
  weekly: 'lastWeekly',
  monthly: 'lastMonthly',
  work: 'lastWork',
  rob: 'lastRob',
};

export async function getCooldown(
  guildId: string,
  userId: string,
  type: CooldownType,
): Promise<string | null> {
  const row = await ensureUser(guildId, userId);
  return (row[COOLDOWN_COLUMN[type]] as string | null) ?? null;
}

export async function setCooldown(guildId: string, userId: string, type: CooldownType): Promise<void> {
  const row = await ensureUser(guildId, userId);
  await db
    .update(economyUsers)
    .set({ [COOLDOWN_COLUMN[type]]: new Date().toISOString(), updatedAt: new Date().toISOString() })
    .where(eq(economyUsers.id, row.id));
}

export async function upsertShopRole(
  guildId: string,
  roleId: string,
  price: number,
  boost = 1,
): Promise<void> {
  await db
    .insert(economyShopRoles)
    .values({ guildId, roleId, price, boost })
    .onConflictDoUpdate({
      target: [economyShopRoles.guildId, economyShopRoles.roleId],
      set: { price, boost },
    });
}

export async function removeShopRole(guildId: string, roleId: string): Promise<boolean> {
  const existing = await db
    .select({ id: economyShopRoles.id })
    .from(economyShopRoles)
    .where(and(eq(economyShopRoles.guildId, guildId), eq(economyShopRoles.roleId, roleId)))
    .limit(1);

  if (!existing[0]) return false;

  await db.delete(economyShopRoles).where(eq(economyShopRoles.id, existing[0].id));
  return true;
}

export async function listShopRoles(guildId: string): Promise<EconomyShopRoleRow[]> {
  return db.select().from(economyShopRoles).where(eq(economyShopRoles.guildId, guildId));
}

export async function getShopRole(guildId: string, roleId: string): Promise<EconomyShopRoleRow | null> {
  const rows = await db
    .select()
    .from(economyShopRoles)
    .where(and(eq(economyShopRoles.guildId, guildId), eq(economyShopRoles.roleId, roleId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function hasOwnedRole(guildId: string, userId: string, roleId: string): Promise<boolean> {
  const rows = await db
    .select({ id: economyOwnedRoles.id })
    .from(economyOwnedRoles)
    .where(
      and(
        eq(economyOwnedRoles.guildId, guildId),
        eq(economyOwnedRoles.userId, userId),
        eq(economyOwnedRoles.roleId, roleId),
      ),
    )
    .limit(1);
  return Boolean(rows[0]);
}

export async function addOwnedRole(guildId: string, userId: string, roleId: string): Promise<void> {
  await db
    .insert(economyOwnedRoles)
    .values({ guildId, userId, roleId })
    .onConflictDoNothing();
}

export async function listOwnedRoleIds(guildId: string, userId: string): Promise<string[]> {
  const rows = await db
    .select({ roleId: economyOwnedRoles.roleId })
    .from(economyOwnedRoles)
    .where(and(eq(economyOwnedRoles.guildId, guildId), eq(economyOwnedRoles.userId, userId)));
  return rows.map((r) => r.roleId);
}

export async function getLeaderboard(guildId: string, limit = 10): Promise<EconomyUserRow[]> {
  return db
    .select()
    .from(economyUsers)
    .where(eq(economyUsers.guildId, guildId))
    .orderBy(desc(sql`${economyUsers.money} + ${economyUsers.bank}`))
    .limit(limit);
}

export async function resetUser(guildId: string, userId: string): Promise<void> {
  await db
    .delete(economyUsers)
    .where(and(eq(economyUsers.guildId, guildId), eq(economyUsers.userId, userId)));
  await db
    .delete(economyOwnedRoles)
    .where(and(eq(economyOwnedRoles.guildId, guildId), eq(economyOwnedRoles.userId, userId)));
}

export async function resetGuild(guildId: string): Promise<number> {
  const rows = await db
    .select({ id: economyUsers.id })
    .from(economyUsers)
    .where(eq(economyUsers.guildId, guildId));

  await db.delete(economyUsers).where(eq(economyUsers.guildId, guildId));
  await db.delete(economyOwnedRoles).where(eq(economyOwnedRoles.guildId, guildId));
  await db.delete(economyShopRoles).where(eq(economyShopRoles.guildId, guildId));

  return rows.length;
}
