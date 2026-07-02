import {
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import type { NpStats } from '@/commands/np/db/npDb';

export function buildNpStatsUI(stats: NpStats, requesterTag: string) {
  const now = Math.floor(Date.now() / 1000);

  return {
    components: [
      new ContainerBuilder()
        .setAccentColor(0x2b2d31)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `### ${icons.np} No-Prefix Statistics`,
              `**Database statistics for no-prefix system**`,
            ].join('\n'),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**${icons.users} User Counts**`,
              `**Total Users:** \`${stats.total}\``,
              `**Active (Timed):** \`${stats.activeTimed}\``,
              `**Lifetime:** \`${stats.lifetime}\``,
              `**Expired:** \`${stats.expired}\``,
              `**Privileged:** \`${stats.privileged}\``,
            ].join('\n'),
          ),
          new TextDisplayBuilder().setContent(
            [
              `**${icons.info} Cache Info**`,
              `**Cached NP:** \`${stats.cachedNp}\``,
              `**Cached NPP:** \`${stats.cachedNpp}\``,
              `**Last Fetch:** <t:${stats.lastFetch}:R>`,
            ].join('\n'),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`-# Requested by ${requesterTag} • <t:${now}:R>`),
        ),
    ],
    flags: MessageFlags.IsComponentsV2,
  };
}
