import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { getDevPage } from '@/commands/stats/pages/dev';
import { getStatsPage } from '@/commands/stats/pages/stats';
import { getSystemPage } from '@/commands/stats/pages/system';
import { getPerformancePage } from '@/commands/stats/pages/performance';

export async function buildStatsUI(client: any, page: string, disabledAll = false) {
  let content = '';

  if (page === 'stats') content = getStatsPage(client);
  if (page === 'dev') content = getDevPage();
  if (page === 'system') content = await getSystemPage();
  if (page === 'performance') content = await getPerformancePage(client);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('stats_page')
          .setLabel('Stats')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabledAll || page === 'stats'),

        new ButtonBuilder()
          .setCustomId('dev_page')
          .setLabel('Developers')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabledAll || page === 'dev'),

        new ButtonBuilder()
          .setCustomId('system_page')
          .setLabel('System')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabledAll || page === 'system'),

        new ButtonBuilder()
          .setCustomId('perf_page')
          .setLabel('Performance')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabledAll || page === 'performance'),
      ),
    );
}
