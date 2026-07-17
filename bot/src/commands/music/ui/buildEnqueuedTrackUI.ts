import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { safeDiscordMediaUrl } from '@/music/albumArt';

export type EnqueuedTrackOptions = {
  title: string;
  uri: string;
  artworkUrl?: string | null;
  position: number;
  durationMs: number;
};

function formatQueuedDuration(ms: number) {
  if (!ms || ms <= 0) return 'Live';
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function buildEnqueuedTrackUI(options: EnqueuedTrackOptions) {
  const link = options.uri?.trim() || '#';
  const title = options.title?.trim() || 'Unknown';
  const art = safeDiscordMediaUrl(options.artworkUrl);
  const duration = formatQueuedDuration(options.durationMs);
  const position = Math.max(1, options.position);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `### ${icons.music} Enqueued Track`,
              `${icons.tick} | Added **[${title}](${link})** to the queue.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(art)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Position: ${position} | Duration: ${duration}`),
    );
}

export function buildEnqueuedTrackReply(options: EnqueuedTrackOptions) {
  return {
    components: [buildEnqueuedTrackUI(options)],
    flags: MessageFlags.IsComponentsV2,
  };
}
