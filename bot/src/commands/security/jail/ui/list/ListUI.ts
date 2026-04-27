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
  total: number,
) {
  /**
   * HEADER
   */
  const start = (page - 1) * 10 + 1;
  const end = start + data.length - 1;

  const header = [
    `**- Jailed Users List**`,
    `> Showing ${start}-${end} of ${total} jailed users`,
  ].join('\n');

  /**
   * LIST
   */
  const list = data
    .map((user, i) => {
      const index = start + i;

      const timestamp = user.timestamp
        ? Math.floor(new Date(user.timestamp).getTime() / 1000)
        : null;

      return [
        `> \`${String(index).padStart(2, '0')}.\` **User**`,
        `>     User: <@${user.userId}>`,
        `>     Reason: ${user.reason || 'No reason'}`,
        `>     Jailed by: <@${user.moderatorId}>`,
        `>     Time: ${timestamp ? `<t:${timestamp}:R>` : 'Unknown'}`,
      ].join('\n');
    })
    .join('\n');

  /**
   * STATS
   */
  const stats = [
    `**- Statistics**`,
    `> Total Jailed Users: **${total}**`,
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
       * BUTTON
       */
      .addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('jail_list_refresh')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji(`${icons.reload}`),
        ),
      )
  );
}
