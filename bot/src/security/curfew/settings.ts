import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { curfewSettings } from '@/db/schema';

export type CurfewLastState = 'started' | 'ended';

export type CurfewSettings = {
  guildId: string;
  enabled: boolean;
  notifyOwner: boolean;
  derankBots: boolean;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  lastState: CurfewLastState;
  changedRoleIds: string[];
};

function normalize(
  row: typeof curfewSettings.$inferSelect | undefined,
  guildId: string,
): CurfewSettings {
  let changedRoleIds: string[] = [];
  try {
    changedRoleIds = row?.changedRoleIds ? JSON.parse(row.changedRoleIds) : [];
  } catch {
    changedRoleIds = [];
  }

  return {
    guildId,
    enabled: row?.enabled ?? false,
    notifyOwner: row?.notifyOwner ?? true,
    derankBots: row?.derankBots ?? false,
    startHour: row?.startHour ?? 21,
    startMinute: row?.startMinute ?? 0,
    endHour: row?.endHour ?? 9,
    endMinute: row?.endMinute ?? 0,
    lastState: (row?.lastState as CurfewLastState) ?? 'ended',
    changedRoleIds: Array.isArray(changedRoleIds) ? changedRoleIds : [],
  };
}

export async function getCurfewSettings(guildId: string): Promise<CurfewSettings> {
  const rows = await db.select().from(curfewSettings).where(eq(curfewSettings.guildId, guildId)).limit(1);
  return normalize(rows[0], guildId);
}

export async function getAllEnabledCurfewSettings(): Promise<CurfewSettings[]> {
  const rows = await db.select().from(curfewSettings).where(eq(curfewSettings.enabled, true));
  return rows.map((row) => normalize(row, row.guildId));
}

export async function upsertCurfewSettings(
  guildId: string,
  patch: Partial<{
    enabled: boolean;
    notifyOwner: boolean;
    derankBots: boolean;
    startHour: number;
    startMinute: number;
    endHour: number;
    endMinute: number;
    lastState: CurfewLastState;
    changedRoleIds: string[];
  }>,
): Promise<CurfewSettings> {
  const current = await getCurfewSettings(guildId);
  const next = {
    enabled: patch.enabled ?? current.enabled,
    notifyOwner: patch.notifyOwner ?? current.notifyOwner,
    derankBots: patch.derankBots ?? current.derankBots,
    startHour: patch.startHour ?? current.startHour,
    startMinute: patch.startMinute ?? current.startMinute,
    endHour: patch.endHour ?? current.endHour,
    endMinute: patch.endMinute ?? current.endMinute,
    lastState: patch.lastState ?? current.lastState,
    changedRoleIds: JSON.stringify(patch.changedRoleIds ?? current.changedRoleIds),
    updatedAt: new Date().toISOString(),
  };

  await db
    .insert(curfewSettings)
    .values({ guildId, ...next })
    .onConflictDoUpdate({
      target: curfewSettings.guildId,
      set: next,
    });

  return getCurfewSettings(guildId);
}
