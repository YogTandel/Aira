import { db } from '@/db';
import { and, eq, isNull, or } from 'drizzle-orm';
import { scamImageHashes } from '@/db/schema';
import { hammingDistanceHex } from './phash';
import { matchOcrKeywords } from './keywords';
import { DEFAULT_HASH_DISTANCE } from './constants';

export type PhashMatch = {
  id: string;
  distance: number;
  label: string | null;
  phash: string;
};

export type MatchResult =
  | { type: 'phash'; match: PhashMatch; phash: string }
  | { type: 'ocr'; keyword: string; phash: string | null; ocrText: string }
  | { type: 'none'; phash: string | null };

export async function findPhashMatch(
  phash: string,
  guildId: string,
  maxDistance = DEFAULT_HASH_DISTANCE,
): Promise<PhashMatch | null> {
  const rows = await db
    .select()
    .from(scamImageHashes)
    .where(or(isNull(scamImageHashes.guildId), eq(scamImageHashes.guildId, guildId)));

  let best: PhashMatch | null = null;
  for (const row of rows) {
    const distance = hammingDistanceHex(phash, row.phash);
    if (distance > maxDistance) continue;
    if (!best || distance < best.distance) {
      best = { id: row.id, distance, label: row.label, phash: row.phash };
    }
  }
  return best;
}

export function findOcrMatch(ocrText: string): string | null {
  return matchOcrKeywords(ocrText);
}

export async function storeOcrAutoHash(
  guildId: string,
  phash: string,
  label?: string,
): Promise<void> {
  if (!phash) return;

  // Exact match already known globally or in this guild
  const existing = await findPhashMatch(phash, guildId, 0);
  if (existing && existing.distance === 0) return;

  const exactGlobal = await db
    .select()
    .from(scamImageHashes)
    .where(and(isNull(scamImageHashes.guildId), eq(scamImageHashes.phash, phash)))
    .limit(1);
  if (exactGlobal.length > 0) return;

  // Shared across all Aira guilds (null guildId = global hash DB)
  await db.insert(scamImageHashes).values({
    guildId: null,
    phash,
    label: label ?? `ocr_auto:${guildId}`,
    source: 'ocr_auto',
  });
}

