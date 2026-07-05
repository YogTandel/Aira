import { and, desc, eq, sql } from 'drizzle-orm';

import { db } from '@/db';
import {
  f1PredictionRounds,
  f1Predictions,
  f1PredictionTotals,
} from '@/db/schema';
import type { PredictionBreakdown } from '@/f1/scoring';

export type F1RoundStatus = 'open' | 'closed' | 'scored';

export type F1RoundRow = typeof f1PredictionRounds.$inferSelect;
export type F1PredictionRow = typeof f1Predictions.$inferSelect;

export async function getOpenRound(guildId: string) {
  const rows = await db
    .select()
    .from(f1PredictionRounds)
    .where(and(eq(f1PredictionRounds.guildId, guildId), eq(f1PredictionRounds.status, 'open')))
    .limit(1);
  return rows[0] ?? null;
}

export async function getActiveRound(guildId: string) {
  const rows = await db
    .select()
    .from(f1PredictionRounds)
    .where(
      and(
        eq(f1PredictionRounds.guildId, guildId),
        sql`${f1PredictionRounds.status} IN ('open', 'closed')`,
      ),
    )
    .orderBy(desc(f1PredictionRounds.openedAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function getRound(guildId: string, season: string, round: string) {
  const rows = await db
    .select()
    .from(f1PredictionRounds)
    .where(
      and(
        eq(f1PredictionRounds.guildId, guildId),
        eq(f1PredictionRounds.season, season),
        eq(f1PredictionRounds.round, round),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function openRound(input: {
  guildId: string;
  season: string;
  round: string;
  raceName: string;
  openedBy: string;
}) {
  await db
    .insert(f1PredictionRounds)
    .values({
      guildId: input.guildId,
      season: input.season,
      round: input.round,
      raceName: input.raceName,
      status: 'open',
      openedBy: input.openedBy,
    })
    .onConflictDoUpdate({
      target: [
        f1PredictionRounds.guildId,
        f1PredictionRounds.season,
        f1PredictionRounds.round,
      ],
      set: {
        raceName: input.raceName,
        status: 'open',
        openedBy: input.openedBy,
        openedAt: sql`(CURRENT_TIMESTAMP)`,
        closedAt: null,
        scoredAt: null,
      },
    });
}

export async function closeRound(guildId: string, season: string, round: string) {
  await db
    .update(f1PredictionRounds)
    .set({
      status: 'closed',
      closedAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(f1PredictionRounds.guildId, guildId),
        eq(f1PredictionRounds.season, season),
        eq(f1PredictionRounds.round, round),
      ),
    );
}

export async function markRoundScored(guildId: string, season: string, round: string) {
  await db
    .update(f1PredictionRounds)
    .set({
      status: 'scored',
      scoredAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(f1PredictionRounds.guildId, guildId),
        eq(f1PredictionRounds.season, season),
        eq(f1PredictionRounds.round, round),
      ),
    );
}

export async function upsertPrediction(input: {
  guildId: string;
  season: string;
  round: string;
  userId: string;
  p1: string;
  p2: string;
  p3: string;
  superHit: string;
  superFlop: string;
  wild: string;
  p1DriverId: string;
  p2DriverId: string;
  p3DriverId: string;
  superHitDriverId: string;
  superFlopDriverId: string;
  wildDriverId: string;
}) {
  await db
    .insert(f1Predictions)
    .values({
      guildId: input.guildId,
      season: input.season,
      round: input.round,
      userId: input.userId,
      p1: input.p1,
      p2: input.p2,
      p3: input.p3,
      superHit: input.superHit,
      superFlop: input.superFlop,
      wild: input.wild,
      p1DriverId: input.p1DriverId,
      p2DriverId: input.p2DriverId,
      p3DriverId: input.p3DriverId,
      superHitDriverId: input.superHitDriverId,
      superFlopDriverId: input.superFlopDriverId,
      wildDriverId: input.wildDriverId,
      points: 0,
      breakdown: null,
      scoredAt: null,
    })
    .onConflictDoUpdate({
      target: [
        f1Predictions.guildId,
        f1Predictions.season,
        f1Predictions.round,
        f1Predictions.userId,
      ],
      set: {
        p1: input.p1,
        p2: input.p2,
        p3: input.p3,
        superHit: input.superHit,
        superFlop: input.superFlop,
        wild: input.wild,
        p1DriverId: input.p1DriverId,
        p2DriverId: input.p2DriverId,
        p3DriverId: input.p3DriverId,
        superHitDriverId: input.superHitDriverId,
        superFlopDriverId: input.superFlopDriverId,
        wildDriverId: input.wildDriverId,
        submittedAt: sql`(CURRENT_TIMESTAMP)`,
        points: 0,
        breakdown: null,
        scoredAt: null,
      },
    });
}

export async function getUserPrediction(
  guildId: string,
  season: string,
  round: string,
  userId: string,
) {
  const rows = await db
    .select()
    .from(f1Predictions)
    .where(
      and(
        eq(f1Predictions.guildId, guildId),
        eq(f1Predictions.season, season),
        eq(f1Predictions.round, round),
        eq(f1Predictions.userId, userId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function listPredictions(guildId: string, season: string, round: string) {
  return db
    .select()
    .from(f1Predictions)
    .where(
      and(
        eq(f1Predictions.guildId, guildId),
        eq(f1Predictions.season, season),
        eq(f1Predictions.round, round),
      ),
    )
    .orderBy(desc(f1Predictions.submittedAt));
}

export async function listUnscoredPredictions(guildId: string, season: string, round: string) {
  return db
    .select()
    .from(f1Predictions)
    .where(
      and(
        eq(f1Predictions.guildId, guildId),
        eq(f1Predictions.season, season),
        eq(f1Predictions.round, round),
        sql`${f1Predictions.scoredAt} IS NULL`,
      ),
    );
}

export async function savePredictionScore(
  guildId: string,
  season: string,
  round: string,
  userId: string,
  points: number,
  breakdown: PredictionBreakdown,
) {
  await db
    .update(f1Predictions)
    .set({
      points,
      breakdown: JSON.stringify(breakdown),
      scoredAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(f1Predictions.guildId, guildId),
        eq(f1Predictions.season, season),
        eq(f1Predictions.round, round),
        eq(f1Predictions.userId, userId),
      ),
    );
}

export async function bumpSeasonTotal(
  guildId: string,
  userId: string,
  season: string,
  points: number,
) {
  await db
    .insert(f1PredictionTotals)
    .values({
      guildId,
      userId,
      season,
      totalPoints: points,
      racesScored: 1,
    })
    .onConflictDoUpdate({
      target: [
        f1PredictionTotals.guildId,
        f1PredictionTotals.userId,
        f1PredictionTotals.season,
      ],
      set: {
        totalPoints: sql`${f1PredictionTotals.totalPoints} + ${points}`,
        racesScored: sql`${f1PredictionTotals.racesScored} + 1`,
        updatedAt: sql`(CURRENT_TIMESTAMP)`,
      },
    });
}

export async function getSeasonLeaderboard(guildId: string, season: string, limit = 15) {
  return db
    .select()
    .from(f1PredictionTotals)
    .where(and(eq(f1PredictionTotals.guildId, guildId), eq(f1PredictionTotals.season, season)))
    .orderBy(desc(f1PredictionTotals.totalPoints))
    .limit(limit);
}
