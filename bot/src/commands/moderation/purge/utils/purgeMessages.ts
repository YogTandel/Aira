import { matchesPurgeType, type PurgeFilterOptions } from '@/commands/moderation/purge/utils/filters';

const MAX_COUNT = 100;
const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;

export type PurgeRequest = PurgeFilterOptions & {
  count: number;
  after?: string;
};

function isAfterMessage(msg: any, afterId?: string) {
  if (!afterId) return true;
  try {
    return BigInt(msg.id) > BigInt(afterId);
  } catch {
    return true;
  }
}

export async function purgeMessages(channel: any, request: PurgeRequest): Promise<number> {
  const count = Math.min(Math.max(request.count, 1), MAX_COUNT);
  const cutoff = Date.now() - FOURTEEN_DAYS;

  let deleted = 0;
  let before: string | undefined;
  let scans = 0;
  const maxScans = 30;

  while (deleted < count && scans < maxScans) {
    scans++;

    const fetched = await channel.messages.fetch({ limit: 100, before }).catch(() => null);
    if (!fetched || fetched.size === 0) break;

    before = fetched.last()?.id;

    const candidates = fetched.filter((msg: any) => {
      if (msg.createdTimestamp < cutoff) return false;
      if (!isAfterMessage(msg, request.after)) return false;
      return matchesPurgeType(msg, request);
    });

    if (candidates.size === 0) {
      if (fetched.size < 100) break;
      continue;
    }

    const batch = [...candidates.values()].slice(0, Math.min(count - deleted, 100));

    try {
      if (batch.length === 1) {
        await batch[0].delete();
      } else {
        await channel.bulkDelete(batch, true);
      }
      deleted += batch.length;
    } catch {
      for (const msg of batch) {
        try {
          await msg.delete();
          deleted++;
          if (deleted >= count) break;
          await new Promise((r) => setTimeout(r, 300));
        } catch {
          // skip undeletable
        }
      }
    }

    if (fetched.size < 100) break;
  }

  return deleted;
}
