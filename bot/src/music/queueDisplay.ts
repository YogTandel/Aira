import { MessageFlags } from 'discord.js';

import { buildQueueUI } from '@/commands/music/ui/buildQueueUI';
import { getDisplayLengthMs } from '@/music/spotifyApi';
import { formatDurationLabel } from '@/music/utils';

export const QUEUE_PAGE_SIZE = 10;

export function buildQueueReply(
  guild: any,
  player: any,
  page = 0,
  buttonPrefix = 'music:queue',
) {
  const current = player.current;
  if (!current) return null;

  const totalQueued = player.queue.length;
  const totalPages = Math.max(1, Math.ceil(totalQueued / QUEUE_PAGE_SIZE));
  const safePage = Math.min(Math.max(0, page), totalPages - 1);

  const start = safePage * QUEUE_PAGE_SIZE;
  const queue = player.queue.slice(start, start + QUEUE_PAGE_SIZE);

  const totalDuration = player.queue.reduce(
    (acc: number, track: any) => acc + getDisplayLengthMs(track),
    0,
  );

  const prevId = safePage > 0 ? `${buttonPrefix}:page:${safePage - 1}` : null;
  const nextId = safePage < totalPages - 1 ? `${buttonPrefix}:page:${safePage + 1}` : null;

  return {
    components: [
      buildQueueUI(
        guild,
        current,
        queue,
        totalQueued,
        totalDuration,
        formatDurationLabel,
        { page: safePage, totalPages, startIndex: start, prevId, nextId },
      ),
    ],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}
