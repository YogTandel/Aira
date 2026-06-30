import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export function buildQueueUI(
  guild: any,
  current: any,
  queue: any[],
  totalQueued: number,
  totalDurationMs: number,
  formatDuration: (ms: number) => string,
) {
  const icon = guild.iconURL({ size: 1024 }) ?? undefined;

  const lines = [
    `${icons.music} **Queue**`,
    '',
    `> **Now Playing:** [${current.info.title}](${current.info.uri}) — \`${formatDuration(current.info.length)}\``,
  ];

  if (queue.length > 0) {
    lines.push('', '- **Up Next**');
    for (let i = 0; i < queue.length; i++) {
      const track = queue[i];
      lines.push(
        `> \`${i + 1}.\` [${track.info.title}](${track.info.uri}) — \`${formatDuration(track.info.length)}\``,
      );
    }
  } else {
    lines.push('', `> ${icons.info} No more tracks in queue.`);
  }

  lines.push(
    '',
    `-# Tracks queued: \`${totalQueued}\` · Total duration: \`${formatDuration(totalDurationMs)}\``,
  );

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            current.info.thumbnail ?? icon ?? 'https://cdn.discordapp.com/embed/avatars/0.png',
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
