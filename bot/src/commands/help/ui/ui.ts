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
import { icons } from '@/utils/icons';
import { getBotAvatar } from '@/utils/getBotProfile';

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

    /**
     *  CATEGORIES
     */
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Categories:**`),

      new TextDisplayBuilder().setContent(
        [
          `${icons.antinuke} **: Security**`,
          `${icons.automod} **: Automod**`,
          `${icons.mod} **: Moderation**`,
          `${icons.paintbrush} **: Customize**`,
          `${icons.utility} **: Utility**`,
          `${icons.others} **: Others**`,
          `${icons.np} **: No Prefix**`,
          `${icons.voice} **: Voice**`,
          `${icons.role} **: Custom Roles**`,
          `${icons.greet} **: Greeting**`,
          `${icons.feedback} **: Feedback**`,
          `${icons.music} **: Music**`,
          `${icons.F1} **: F1**`,
          `${icons.vcroleemoji} **: Temp Voice**`,
          `${icons.ticket} **: Ticket**`,
          `${icons.logs} **: Logger**`,
          `${icons.fun} **: Fun**`,
          `${icons.youtube} **: YouTube**`,
          `${icons.twitch} **: Twitch**`,
          `${icons.rank} **: Rank**`,
          `${icons.minecraft} **: Minecraft**`,
          `${icons.valorant} **: Valorant**`,
        ].join('\n'),
      ),
    )

    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )

    /**
     *  SELECT MENU
     */
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('help_category')
          .setPlaceholder('Choose a category')
          .addOptions([
            {
              label: 'Home',
              value: 'home',
              description: 'Go back to main help page',
              emoji: {
                id: '1496478229043875912',
                name: 'home',
              },
            },
            {
              label: 'Security',
              value: 'security',
              description: 'Show all Security commands',
              emoji: {
                id: '1496507959109484574',
                name: 'antinuke',
              },
            },
            {
              label: 'Automod',
              value: 'automod',
              description: 'Show all Automod commands',
              emoji: {
                id: '1496465364270448721',
                name: 'automod',
              },
            },
            {
              label: 'Moderation',
              value: 'moderation',
              description: 'Show all Moderation commands',
              emoji: {
                id: '1496508981546582056',
                name: 'mod',
              },
            },
            {
              label: 'Customize',
              value: 'customize',
              description: 'Show all Customize commands',
              emoji: {
                id: '1496508015757758617',
                name: 'customize',
              },
            },
            {
              label: 'Utility',
              value: 'utility',
              description: 'Show all Utility commands',
              emoji: {
                id: '1496508597381628115',
                name: 'utility',
              },
            },
            {
              label: 'Feedback',
              value: 'feedback',
              description: 'Show all Feedback system commands',
              emoji: {
                id: '1496537539886973048',
                name: 'feedback',
              },
            },
            {
              label: 'Music',
              value: 'music',
              description: 'Show all Music commands',
              emoji: {
                id: '1496513592571199558',
                name: 'music',
              },
            },
            {
              label: 'F1',
              value: 'f1',
              description: 'Show all F1 commands',
              emoji: {
                id: '1498679824171008118',
                name: 'F1',
              },
            },
            {
              label: 'Temp Voice',
              value: 'temp_voice',
              description: 'Show all Temp Voice commands',
              emoji: {
                id: '1496515107218395197',
                name: 'temp_voice',
              },
            },
            {
              label: 'Ticket',
              value: 'ticket',
              description: 'Show all Ticket commands',
              emoji: {
                id: '1496520100600221738',
                name: 'ticket',
              },
            },
            {
              label: 'Logger',
              value: 'logger',
              description: 'Show all Logger commands',
              emoji: {
                id: '1496531699197284492',
                name: 'Logger',
              },
            },
            {
              label: 'Others',
              value: 'others',
              description: 'Show all auto-responder commands',
              emoji: {
                id: '1496509468651950211',
                name: 'others',
              },
            },
            {
              label: 'No Prefix',
              value: 'np',
              description: 'Show all No Prefix commands',
              emoji: {
                id: '1496507931779268688',
                name: 'np',
              },
            },
            {
              label: 'Voice',
              value: 'voice',
              description: 'Show all Voice commands',
              emoji: {
                id: '1496509907816677426',
                name: 'voice',
              },
            },
            {
              label: 'Custom Roles',
              value: 'custom_roles',
              description: 'Show all Roles commands',
              emoji: {
                id: '1496511049103310968',
                name: 'custom_roles',
              },
            },
            {
              label: 'Greeting',
              value: 'greeting',
              description: 'Show all Greeting and event system commands',
              emoji: {
                id: '1496512938079424643',
                name: 'greeting',
              },
            },
            {
              label: 'Fun',
              value: 'fun',
              description: 'Show all Fun commands',
              emoji: {
                id: '1496531716272029898',
                name: 'fun',
              },
            },
            {
              label: 'YouTube',
              value: 'youtube',
              description: 'Show all YouTube integration commands',
              emoji: {
                id: '1496479436156047553',
                name: 'youtube',
              },
            },
            {
              label: 'Twitch',
              value: 'twitch',
              description: 'Show all Twitch integration commands',
              emoji: {
                id: '1496480336131915837',
                name: 'twitch',
              },
            },
            {
              label: 'Rank',
              value: 'rank',
              description: 'Show all Rank system commands',
              emoji: {
                id: '1496532132779262123',
                name: 'rank',
              },
            },
            {
              label: 'Minecraft',
              value: 'minecraft',
              description: 'Show all Minecraft commands',
              emoji: {
                id: '1496533988511059999',
                name: 'minecraft',
              },
            },
            {
              label: 'Valorant',
              value: 'valorant',
              description: 'Show all Valorant commands',
              emoji: {
                id: '1496533985688420552',
                name: 'valorant',
              },
            },
          ]),
      ),
    )

    /**
     *  BUTTONS
     */
    .addActionRowComponents(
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
      .setURL(`https://discord.gg/DgVYYukE83t`),

    new ButtonBuilder()
      .setDisabled(true)
      .setLabel('Comming Soon: Website')
      .setStyle(ButtonStyle.Link)
      .setEmoji({
        id: '1494922376734052393',
        name: 'website',
      })
      .setURL(`https://your-site.com`),
  );

  return [container, outsideRow];
}
