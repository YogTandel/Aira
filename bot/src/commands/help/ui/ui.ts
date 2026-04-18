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
import { env } from '@/config/env';
import { icons } from '@/utils/icons';

export function buildHelpContainer(client: any, totalCommands: number) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`- **Aira Help Menu**`),

          new TextDisplayBuilder().setContent(
            `> My prefix for this server is \`${env.PREFIX}\`\n> I have \`${totalCommands}\` commands`,
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
        ),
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
          `${icons.autoplay} **: Voice**`,
          `${icons.role} **: Custom Roles**`,
          `${icons.greet} **: Greeting**`,
          `${icons.feedback} **: Feedback**`,
          `${icons.volumeup} **: Music**`,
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
                id: '1494747358150267101',
                name: 'home',
              },
            },
            {
              label: 'Security',
              value: 'security',
              description: 'Show all Security commands',
              emoji: {
                id: '1494721992530858205',
                name: 'antinuke',
              },
            },
            {
              label: 'Automod',
              value: 'automod',
              description: 'Show all Automod commands',
              emoji: {
                id: '1494722670669856768',
                name: 'automod',
              },
            },
            {
              label: 'Moderation',
              value: 'moderation',
              description: 'Show all Moderation commands',
              emoji: {
                id: '1494723155313561691',
                name: 'mod',
              },
            },
            {
              label: 'Customize',
              value: 'Customize',
              description: 'Show all Customize commands',
              emoji: {
                id: '1494931954490015775',
                name: 'Customize',
              },
            },
            {
              label: 'Utility',
              value: 'utility',
              description: 'Show all Utility commands',
              emoji: {
                id: '1494723678628221088',
                name: 'utility',
              },
            },
            {
              label: 'Feedback',
              value: 'feedback',
              description: 'Show all Feedback system commands',
              emoji: {
                id: '1494738016512639086',
                name: 'feedback',
              },
            },
            {
              label: 'Music',
              value: 'music',
              description: 'Show all Music commands',
              emoji: {
                id: '1494738733164003550',
                name: 'music',
              },
            },
            {
              label: 'Temp Voice',
              value: 'Temp Voice',
              description: 'Show all Temp Voice commands',
              emoji: {
                id: '1494739518644027602',
                name: 'Temp Voice',
              },
            },
            {
              label: 'Ticket',
              value: 'ticket',
              description: 'Show all Ticket commands',
              emoji: {
                id: '1494740129317785862',
                name: 'ticket',
              },
            },
            {
              label: 'Logger',
              value: 'logger',
              description: 'Show all Logger commands',
              emoji: {
                id: '1494740772317302937',
                name: 'Logger',
              },
            },
            {
              label: 'Others',
              value: 'Others',
              description: 'Show all AutoResponder commands',
              emoji: {
                id: '1494724709525487646',
                name: 'Others',
              },
            },
            {
              label: 'No Prefix',
              value: 'No Prefix',
              description: 'Show all No Prefix commands',
              emoji: {
                id: '1494730379716726885',
                name: 'No Prefix',
              },
            },
            {
              label: 'Voice',
              value: 'Voice',
              description: 'Show all Voice commands',
              emoji: {
                id: '1494735879858688141',
                name: 'Voice',
              },
            },
            {
              label: 'Custom Roles',
              value: 'Custom Roles',
              description: 'Show all Roles commands',
              emoji: {
                id: '1494736942569492521',
                name: 'Custom Roles',
              },
            },
            {
              label: 'Greeting',
              value: 'Greeting',
              description: 'Show all Greeting and event system commands',
              emoji: {
                id: '1494737509542920393',
                name: 'Greeting',
              },
            },
            {
              label: 'Fun',
              value: 'Fun',
              description: 'Show all Fun commands',
              emoji: {
                id: '1494741403652067549',
                name: 'Fun',
              },
            },
            {
              label: 'YouTube',
              value: 'YouTube',
              description: 'Show all YouTube integration commands',
              emoji: {
                id: '1494741861632577667',
                name: 'YouTube',
              },
            },
            {
              label: 'Twitch',
              value: 'Twitch',
              description: 'Show all Twitch integration commands',
              emoji: {
                id: '1494917798785191997',
                name: 'Twitch',
              },
            },
            {
              label: 'Rank',
              value: 'Rank',
              description: 'Show all Rank system commands',
              emoji: {
                id: '1494923475624657017',
                name: 'Rank',
              },
            },
            {
              label: 'Minecraft',
              value: 'Minecraft',
              description: 'Show all Minecraft commands',
              emoji: {
                id: '1494936739792420975',
                name: 'Minecraft',
              },
            },
            {
              label: 'Valorant',
              value: 'Valorant',
              description: 'Show all Valorant commands',
              emoji: {
                id: '1495013914159612004',
                name: 'Valorant',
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
