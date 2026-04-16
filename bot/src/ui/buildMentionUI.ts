import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { env } from '@/config/env';

export function buildMentionUI(client: any, message: any) {
  const user = message.author;
  const guild = message.guild;

  const prefix = env.PREFIX;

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
              .setURL('https://discord.gg/DgVYYukE83'),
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
              .setURL(
                `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot`,
              ),
          ),
      )
  );
}
