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
import { getBotAvatar } from '@/utils/getBotProfile';
import { buildBotInviteUrl, SUPPORT_SERVER_URL, WEBSITE_URL } from '@/commands/utility/invite/utils/links';

function formatGreeting(user: any, botName: string, mentionUser: boolean) {
  const name = mentionUser
    ? `<@${user.id}>`
    : `**${user.globalName ?? user.username}**`;

  return `> Hey ${name}!\n> Ready to invite **${botName}** to your server?`;
}

export function buildInviteUI(client: any, user: any, profile?: any, mentionUser = false) {
  const botName = profile?.botName?.trim() || client.user.username;
  const avatar = getBotAvatar(client, profile);
  const inviteUrl = buildBotInviteUrl(client.user.id);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`- **Invite ${botName} to Your Server**`),
          new TextDisplayBuilder().setContent(formatGreeting(user, botName, mentionUser)),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Add ${botName}:**`),
      new TextDisplayBuilder().setContent(
        [
          `> Add ${botName} to your server and unlock powerful features!`,
          ``,
          `${icons.shield} **Security** — Antinuke, jail & whitelist`,
          `${icons.automod} **Automod** — Spam, links & bad words`,
          `${icons.mod} **Moderation** — Ban, mute, timeout & more`,
          `${icons.paintbrush} **Customize** — Per-server bot profile`,
        ].join('\n'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel('Invite Me')
          .setStyle(ButtonStyle.Link)
          .setURL(inviteUrl)
          .setEmoji(icons.bot),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Need Support?**`),
      new TextDisplayBuilder().setContent(`> Join our support server for help and updates!`),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel('Support Server')
          .setStyle(ButtonStyle.Link)
          .setURL(SUPPORT_SERVER_URL)
          .setEmoji(icons.earlysupporter),
        new ButtonBuilder()
          .setLabel('Website')
          .setStyle(ButtonStyle.Link)
          .setURL(WEBSITE_URL)
          .setEmoji(icons.website),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Developed by **sm0kii** • Powered by **Aira**`),
    );
}
