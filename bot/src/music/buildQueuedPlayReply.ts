import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import {
  buildEnqueuedTrackReply,
  type EnqueuedTrackOptions,
} from '@/commands/music/ui/buildEnqueuedTrackUI';
import type { PlayMusicResult } from '@/music/playMusic';

function fleetPlayAddedText(result: {
  type: string;
  title?: string;
  count?: number;
  workerId?: string;
}) {
  const label = result.workerId === '0' ? 'Main Aira' : `Player ${result.workerId}`;
  if (result.type === 'playlist') {
    return `${icons.music} Added **${result.count}** track${result.count === 1 ? '' : 's'}${result.title ? ` from **${result.title}**` : ''} on ${label}.`;
  }
  return `${icons.music} Added **${result.title}** to the queue on ${label}.`;
}

function canBuildEnqueuedCard(
  result: Extract<PlayMusicResult, { ok: true }>,
): result is Extract<PlayMusicResult, { ok: true }> & EnqueuedTrackOptions {
  return (
    Boolean(result.queued) &&
    result.type === 'track' &&
    Boolean(result.uri) &&
    typeof result.queuePosition === 'number'
  );
}

/** V2 enqueued card when metadata is available; otherwise plain text fallback. */
export function buildQueuedPlayReply(
  result: Extract<PlayMusicResult, { ok: true }>,
  options?: { fleetLabel?: boolean },
) {
  if (canBuildEnqueuedCard(result)) {
    return buildEnqueuedTrackReply({
      title: result.title ?? 'Unknown',
      uri: result.uri!,
      artworkUrl: result.artworkUrl,
      position: result.queuePosition!,
      durationMs: result.durationMs ?? 0,
    });
  }

  if (options?.fleetLabel) {
    return buildSimpleReply(fleetPlayAddedText(result), false);
  }

  if (result.type === 'playlist') {
    return buildSimpleReply(
      `${icons.music} Added **${result.count}** track${result.count === 1 ? '' : 's'}${result.title ? ` from **${result.title}**` : ''}.`,
      false,
    );
  }

  return buildSimpleReply(`${icons.music} Added **${result.title}** to the queue.`, false);
}
