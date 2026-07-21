import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { autoroleSettings } from '@/db/schema';

export async function getAutoroleIds(guildId: string): Promise<string[]> {
  const row = await db
    .select({ roleIds: autoroleSettings.roleIds })
    .from(autoroleSettings)
    .where(eq(autoroleSettings.guildId, guildId))
    .limit(1);

  return row[0]?.roleIds ?? [];
}

export async function setAutoroleIds(guildId: string, roleIds: string[]): Promise<void> {
  const unique = [...new Set(roleIds)].slice(0, 8);

  await db
    .insert(autoroleSettings)
    .values({ guildId, roleIds: unique })
    .onConflictDoUpdate({
      target: autoroleSettings.guildId,
      set: { roleIds: unique, updatedAt: new Date().toISOString() },
    });
}

export async function clearAutoroleIds(guildId: string): Promise<void> {
  await db.delete(autoroleSettings).where(eq(autoroleSettings.guildId, guildId));
}
