import type { F1RaceResult } from '@/f1/types';

export type PredictionBreakdown = {
  p1: number;
  p2: number;
  p3: number;
  super_hit: number;
  super_flop: number;
  wild: number;
};

export type PredictionInput = {
  p1: string;
  p2: string;
  p3: string;
  super_hit: string;
  super_flop: string;
  wild: string;
};

function posOf(driverId: string, results: F1RaceResult[]) {
  const row = results.find((r) => r.driver.driverId === driverId);
  if (!row) return null;
  const p = parseInt(row.positionText, 10);
  return Number.isFinite(p) ? p : parseInt(row.position, 10);
}

function isDnf(result: F1RaceResult) {
  const status = (result.status ?? '').toLowerCase();
  return status.includes('retired') || status === 'disqualified' || status === 'dnf';
}

export function scorePrediction(
  pick: PredictionInput,
  results: F1RaceResult[],
): { points: number; breakdown: PredictionBreakdown } {
  const breakdown: PredictionBreakdown = {
    p1: 0,
    p2: 0,
    p3: 0,
    super_hit: 0,
    super_flop: 0,
    wild: 0,
  };

  const podium = results
    .filter((r) => ['1', '2', '3'].includes(String(r.positionText)))
    .map((r) => r.driver.driverId);

  if (pick.p1 && podium[0] === pick.p1) breakdown.p1 = 25;
  if (pick.p2 && podium[1] === pick.p2) breakdown.p2 = 18;
  if (pick.p3 && podium[2] === pick.p3) breakdown.p3 = 15;

  const main = new Set([pick.p1, pick.p2, pick.p3].filter(Boolean));

  if (pick.super_hit && !main.has(pick.super_hit)) {
    const pos = posOf(pick.super_hit, results);
    if (pos !== null && pos >= 1 && pos <= 3) breakdown.super_hit = 10;
  }

  if (pick.super_flop) {
    const row = results.find((r) => r.driver.driverId === pick.super_flop);
    const pos = posOf(pick.super_flop, results);
    if (row && (isDnf(row) || (pos !== null && pos >= 15))) breakdown.super_flop = 10;
  }

  if (pick.wild) {
    const pos = posOf(pick.wild, results);
    if (pos !== null && pos >= 4 && pos <= 10) breakdown.wild = 5;
  }

  const points =
    breakdown.p1 +
    breakdown.p2 +
    breakdown.p3 +
    breakdown.super_hit +
    breakdown.super_flop +
    breakdown.wild;

  return { points, breakdown };
}
