import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { env } from '@/config/env';
import { icons } from '@/utils/icons';
import { getBotAvatar, getBotBanner } from '@/utils/getBotProfile';
import { buildBotInviteUrl, SUPPORT_SERVER_URL, WEBSITE_URL } from '@/commands/utility/invite/utils/links';

function formatUptime() {
  const seconds = Math.floor(process.uptime());
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function buildDevInviteUI(client: any, user: any, profile?: any) {
  const botName = profile?.botName?.trim() || client.user.username;
  const avatar = getBotAvatar(client, profile);
  const banner = getBotBanner(profile);
  const inviteUrl = buildBotInviteUrl(client.user.id);

  const guildCount = client.guilds.cache.size;
  const memberCount = client.guilds.cache.reduce(
    (acc: number, g: any) => acc + (g.memberCount ?? 0),
    0,
  );

  const container = new ContainerBuilder();

  if (banner) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({ media: { url: banner } }),
    );
  }

  container
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.crown} **Aira Developer Panel**`,
          ),
          new TextDisplayBuilder().setContent(
            `> Welcome back, **${user.globalName ?? user.username}** — live bot overview`,
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **${botName} — Runtime**`),
      new TextDisplayBuilder().setContent(
        [
          `> ${icons.server} **Servers:** \`${guildCount.toLocaleString()}\``,
          `> ${icons.users} **Members:** \`${memberCount.toLocaleString()}\``,
          `> ${icons.time} **Uptime:** \`${formatUptime()}\``,
          `> ${icons.info} **Version:** \`v${env.VERSION}\``,
          `> ${icons.bot} **Client ID:** \`${client.user.id}\``,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Quick Actions**`),
      new TextDisplayBuilder().setContent(
        `> Share the public invite, jump to support, or copy the OAuth link below.`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel('OAuth Invite')
          .setStyle(ButtonStyle.Link)
          .setURL(inviteUrl),
        new ButtonBuilder()
          .setLabel('Support Server')
          .setStyle(ButtonStyle.Link)
          .setURL(SUPPORT_SERVER_URL),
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
      new TextDisplayBuilder().setContent(`- **Public invite message preview**`),
      new TextDisplayBuilder().setContent(
        [
          `> Users see the standard invite card with features & support links.`,
          `> Run \`invite\` from a non-dev account to preview the public UI.`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# ${icons.crown} Developer access • **sm0kii** • Aira v${env.VERSION}`,
      ),
    );

  return container;
}
