import { icons } from '@/utils/icons';
import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

export function buildJailListUI(
  client: any,
  guild: any,
  data: any[],
  page: number,
  totalPages: number,
) {
  /**
   * HEADER TEXT
   */
  const header = [
    `**- Jailed Users List**`,
    `> Showing ${(page - 1) * 10 + 1}-${(page - 1) * 10 + data.length} of ${
      data.length
    } jailed users`,
  ].join('\n');

  /**
   * USERS LIST
   */
  const list = data
    .map((user, i) => {
      const index = (page - 1) * 10 + i + 1;

      return [
        `> \`${String(index).padStart(2, '0')}.\` **${user.username || 'Unknown'}**`,
        `>     User: <@${user.userId}>`,
        `>     Reason: ${user.reason || 'No reason'}`,
        `>     Jailed by: <@${user.moderatorId}>`,
        `>     Time: <t:${user.timestamp}:R>`,
      ].join('\n');
    })
    .join('\n');

  /**
   * STATS
   */
  const stats = [
    `**- Statistics**`,
    `> Total Jailed Users: **${data.length}**`,
    `> Page: **${page}/${totalPages}**`,
  ].join('\n');

  return (
    new ContainerBuilder()
      /**
       * HEADER
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(new TextDisplayBuilder().setContent(header))
          .setThumbnailAccessory(
            new ThumbnailBuilder().setURL(
              guild.iconURL({ size: 1024 }) || client.user.displayAvatarURL(),
            ),
          ),
      )

      /**
       * DIVIDER
       */
      .addSeparatorComponents()

      /**
       * LIST
       */
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(list))

      /**
       * DIVIDER
       */
      .addSeparatorComponents()

      /**
       * STATS
       */
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(stats))

      /**
       * BUTTONS
       */
      .addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('refresh')
            .setStyle(ButtonStyle.Success)
            .setEmoji(`${icons.reload}`)
            .setDisabled(true),
        ),
      )
  );
}
