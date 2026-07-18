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
import { getDisplayLengthMs, getEnrichedTrackInfo } from '@/music/spotifyApi';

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
  const currentInfo = getEnrichedTrackInfo(current);
  const currentArt =
    currentInfo.thumbnail || icon || 'https://cdn.discordapp.com/embed/avatars/0.png';

  const lines = [
    `${icons.music} **Queue**`,
    '',
    `> **Now Playing:** [${currentInfo.title}](${currentInfo.uri || current.info.uri}) — \`${formatDuration(getDisplayLengthMs(current))}\``,
  ];

  if (queue.length > 0) {
    lines.push('', '- **Up Next**');
    const startIndex = pagination?.startIndex ?? 0;
    for (let i = 0; i < queue.length; i++) {
      const track = queue[i];
      const info = getEnrichedTrackInfo(track);
      lines.push(
        `> \`${startIndex + i + 1}.\` [${info.title}](${info.uri || track.info.uri}) — \`${formatDuration(getDisplayLengthMs(track))}\``,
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
    `-# ${pageInfo}Tracks queued: \`${totalQueued}\` · Queue length: \`${totalDurationMs > 0 ? formatDuration(totalDurationMs) : '0:00'}\``,
  );

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(currentArt)),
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
