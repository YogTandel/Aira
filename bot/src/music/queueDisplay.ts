import { MessageFlags } from 'discord.js';

import { buildQueueUI } from '@/commands/music/ui/buildQueueUI';
import { formatDurationLabel } from '@/music/utils';

export function buildQueueReply(guild: any, player: any) {
  const current = player.current;
  if (!current) return null;

  const queue = player.queue.length > 10 ? player.queue.slice(0, 10) : player.queue;
  const totalDuration = player.queue.reduce(
    (acc: number, track: any) => acc + (track.info.length ?? 0),
    0,
  );

  return {
    components: [
      buildQueueUI(
        guild,
        current,
        queue,
        player.queue.length,
        totalDuration,
        formatDurationLabel,
      ),
    ],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}
