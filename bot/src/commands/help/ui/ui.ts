import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { getBotAvatar } from '@/utils/getBotProfile';
import {
  SUPPORT_SERVER_URL,
  WEBSITE_URL,
} from '@/commands/utility/invite/utils/links';

import {
  buildCategoryGridText,
  buildHelpSelectMenuRows,
} from '@/commands/help/ui/helpCategories';

export function buildHelpContainer(
  client: any,
  stats: {
    totalCommands: number;
    totalSubcommands: number;
    totalAll: number;
  },
  prefix: string,
  profile?: any,
) {
  const avatar = getBotAvatar(client, profile);
  const botName = profile?.botName?.trim() || client.user.username || 'Aira';
  const categoryGrid = buildCategoryGridText();
  const selectRows = buildHelpSelectMenuRows();

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`- **${botName} Help Menu**`),
          new TextDisplayBuilder().setContent(
            [
              `> My prefix for this server is \`${prefix}\``,
              `> Categories: \`${stats.totalCommands}\``,
              `> Commands: \`${stats.totalSubcommands}\``,
              `> Total: \`${stats.totalAll}\``,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Categories:**`),
      new TextDisplayBuilder().setContent(categoryGrid),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  for (const row of selectRows) {
    container.addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(row.customId)
          .setPlaceholder(row.placeholder)
          .addOptions([...row.options]),
      ),
    );
  }

  container.addActionRowComponents(
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('help_search_command')
        .setLabel('Find Command')
        .setEmoji({
          id: '1494745209483956335',
          name: 'search',
        })
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('help_search_module')
        .setLabel('Find Module')
        .setEmoji({
          id: '1494745209483956335',
          name: 'search',
        })
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('help_close').setStyle(ButtonStyle.Danger).setEmoji({
        id: '1494743902220189706',
        name: 'delete',
      }),
    ),
  );

  const outsideRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel('Invite Me')
      .setStyle(ButtonStyle.Link)
      .setEmoji({
        id: '1478443926120697906',
        name: 'Bot',
      })
      .setURL(
        `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot`,
      ),
    new ButtonBuilder()
      .setLabel('Support Server')
      .setStyle(ButtonStyle.Link)
      .setEmoji({
        id: '1494922150627381339',
        name: 'server',
      })
      .setURL(SUPPORT_SERVER_URL),
    new ButtonBuilder()
      .setLabel('Website')
      .setStyle(ButtonStyle.Link)
      .setEmoji({
        id: '1494922376734052393',
        name: 'website',
      })
      .setURL(WEBSITE_URL),
  );

  return [container, outsideRow];
}
