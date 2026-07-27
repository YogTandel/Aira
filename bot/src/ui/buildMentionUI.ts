import {
  ButtonStyle,
  ButtonBuilder,
  SectionBuilder,
  ContainerBuilder,
  ThumbnailBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
  SeparatorSpacingSize,
} from 'discord.js';

import { buildBotInviteUrl, SUPPORT_SERVER_URL, WEBSITE_URL } from '@/commands/utility/invite/utils/links';

export function buildMentionUI(client: any, message: any, prefix: string) {
  const user = message.author;
  const guild = message.guild;

  return (
    new ContainerBuilder()

      /**
       * 👋 HEADER
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`### Hey, <@${user.id}>`),
            new TextDisplayBuilder().setContent(
              `> My prefix in **${guild?.name}** is \`${prefix}\`\n> I’m ${client.user.username} your all-in-one assistant`,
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
       * 🚀 GET STARTED
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `### Here’s how you can get started:\n` +
            `> Use \`${prefix}help\` to see everything I can do!\n` +
            `> Music: \`@${client.user.username} play <song>\` or \`${prefix}p <song>\`\n` +
            `> Use \`${prefix}antinuke\` to protect your server.`,
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * 🆘 SUPPORT
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `### Need Assistance?\nUse \`${prefix}help\` or Support Server for help`,
            ),
          )
          .setButtonAccessory(
            new ButtonBuilder()
              .setLabel('Support Server')
              .setStyle(ButtonStyle.Link)
              .setURL(SUPPORT_SERVER_URL),
          ),
      )

      /**
       * 🌐 WEBSITE
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `### Website\nBrowse commands, features & docs`,
            ),
          )
          .setButtonAccessory(
            new ButtonBuilder()
              .setLabel('Website')
              .setStyle(ButtonStyle.Link)
              .setURL(WEBSITE_URL),
          ),
      )

      /**
       * 📩 INVITE
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `### Invite Me\n${client.user.username} makes server life easy`,
            ),
          )
          .setButtonAccessory(
            new ButtonBuilder()
              .setLabel('Invite Me')
              .setStyle(ButtonStyle.Link)
              .setURL(buildBotInviteUrl(client.user.id)),
          ),
      )
  );
}
