import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import { githubWatches, type GithubWatchKind } from '@/db/schema';

export type GithubWatchRow = typeof githubWatches.$inferSelect;

export async function listGithubWatches(guildId?: string) {
  if (guildId) {
    return db.select().from(githubWatches).where(eq(githubWatches.guildId, guildId));
  }
  return db.select().from(githubWatches).where(eq(githubWatches.enabled, true));
}

export async function listEnabledGithubWatches() {
  return db.select().from(githubWatches).where(eq(githubWatches.enabled, true));
}

export async function addGithubWatch(options: {
  guildId: string;
  channelId: string;
  kind: GithubWatchKind;
  target: string;
  events?: string[] | null;
  createdBy?: string;
}) {
  const target = options.target.trim().toLowerCase();
  const existing = await db
    .select()
    .from(githubWatches)
    .where(
      and(
        eq(githubWatches.guildId, options.guildId),
        eq(githubWatches.kind, options.kind),
        eq(githubWatches.target, target),
        eq(githubWatches.channelId, options.channelId),
      ),
    )
    .limit(1);

  if (existing[0]) {
    return { ok: false as const, reason: 'exists' as const, watch: existing[0] };
  }

  const [row] = await db
    .insert(githubWatches)
    .values({
      guildId: options.guildId,
      channelId: options.channelId,
      kind: options.kind,
      target,
      events: options.events ?? null,
      seenIds: [],
      enabled: true,
      createdBy: options.createdBy,
    })
    .returning();

  return { ok: true as const, watch: row! };
}

export async function removeGithubWatch(
  guildId: string,
  kind: GithubWatchKind,
  target: string,
  channelId?: string,
) {
  const normalized = target.trim().toLowerCase();
  const rows = await db
    .select()
    .from(githubWatches)
    .where(
      and(
        eq(githubWatches.guildId, guildId),
        eq(githubWatches.kind, kind),
        eq(githubWatches.target, normalized),
        ...(channelId ? [eq(githubWatches.channelId, channelId)] : []),
      ),
    );

  if (!rows.length) return { ok: false as const, removed: 0 };
  for (const row of rows) {
    await db.delete(githubWatches).where(eq(githubWatches.id, row.id));
  }
  return { ok: true as const, removed: rows.length };
}

export async function updateGithubWatchSeenIds(id: string, seenIds: string[]) {
  await db
    .update(githubWatches)
    .set({
      seenIds,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(githubWatches.id, id));
}
