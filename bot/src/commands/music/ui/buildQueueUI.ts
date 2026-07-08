import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export interface QueuePagination {
  page: number;
  totalPages: number;
  startIndex: number;
  prevId: string | null;
  nextId: string | null;
}

export function buildQueueUI(
  guild: any,
  current: any,
  queue: any[],
  totalQueued: number,
  totalDurationMs: number,
  formatDuration: (ms: number) => string,
  pagination?: QueuePagination,
) {
  const icon = guild.iconURL({ size: 1024 }) ?? undefined;

  const lines = [
    `${icons.music} **Queue**`,
    '',
    `> **Now Playing:** [${current.info.title}](${current.info.uri}) — \`${formatDuration(current.info.length)}\``,
  ];

  if (queue.length > 0) {
    lines.push('', '- **Up Next**');
    const startIndex = pagination?.startIndex ?? 0;
    for (let i = 0; i < queue.length; i++) {
      const track = queue[i];
      lines.push(
        `> \`${startIndex + i + 1}.\` [${track.info.title}](${track.info.uri}) — \`${formatDuration(track.info.length)}\``,
      );
    }
  } else {
    lines.push('', `> ${icons.info} No more tracks in queue.`);
  }

  const pageInfo =
    pagination && pagination.totalPages > 1
      ? `Page \`${pagination.page + 1}/${pagination.totalPages}\` · `
      : '';

  lines.push(
    '',
    `-# ${pageInfo}Tracks queued: \`${totalQueued}\` · Total duration: \`${formatDuration(totalDurationMs)}\``,
  );

  const container = new ContainerBuilder()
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

  if (pagination && pagination.totalPages > 1) {
    const row = new ActionRowBuilder<ButtonBuilder>();

    row.addComponents(
      new ButtonBuilder()
        .setCustomId(pagination.prevId ?? 'queue:prev:disabled')
        .setLabel('◀ Prev')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(!pagination.prevId),
    );

    row.addComponents(
      new ButtonBuilder()
        .setCustomId(pagination.nextId ?? 'queue:next:disabled')
        .setLabel('Next ▶')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(!pagination.nextId),
    );

    container.addActionRowComponents(row);
  }

  return container;
}
