import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { type ServerInfoData } from '@/commands/utility/serverinfo/utils/getServerInfo';

function formatNum(n: number) {
  return n.toLocaleString();
}

function boostLabel(tier: number) {
  if (tier <= 0) return 'None';
  return `Level ${tier}`;
}

function formatFeatures(features: string[]) {
  if (features.length === 0) return '> No special features';
  const shown = features.slice(0, 8);
  const lines = shown.map((f) => `> ${icons.tick} ${f}`);
  if (features.length > shown.length) {
    lines.push(`> -# +${features.length - shown.length} more`);
  }
  return lines.join('\n');
}

export function buildServerInfoUI(guild: any, info: ServerInfoData, requestedBy?: any) {
  const icon = guild.iconURL({ size: 1024 }) ?? 'https://cdn.discordapp.com/embed/avatars/0.png';
  const created = `<t:${Math.floor(info.createdTimestamp / 1000)}:R>`;
  const createdFull = `<t:${Math.floor(info.createdTimestamp / 1000)}:f>`;

  const container = new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`${icons.server} **${info.name}**`),
        new TextDisplayBuilder().setContent(
          info.description
            ? `> ${info.description}\n> Created ${created} · ID \`${info.id}\``
            : `> Created ${created} · ID \`${info.id}\``,
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Overview**`),
      new TextDisplayBuilder().setContent(
        [
          `> ${icons.crown} **Owner:** **${info.ownerTag}** (\`${info.ownerId}\`)`,
          `> ${icons.time} **Created:** ${createdFull}`,
          `> ${icons.users} **Members:** \`${formatNum(info.memberCount)}\``,
          info.onlineCount !== null
            ? `> ${icons.tick} **Online (approx):** \`${formatNum(info.onlineCount)}\``
            : null,
        ]
          .filter(Boolean)
          .join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Server Stats**`),
      new TextDisplayBuilder().setContent(
        [
          `> ${icons.crown} **Boosts:** \`${formatNum(info.boostCount)}\` (${boostLabel(info.boostTier)})`,
          `> ${icons.channel} **Channels:** \`${formatNum(info.textChannels + info.voiceChannels + info.stageChannels + info.forumChannels)}\``,
          `> ${icons.role} **Roles:** \`${formatNum(info.roleCount)}\``,
          `> **Emojis:** \`${formatNum(info.emojiCount)}\` · **Stickers:** \`${formatNum(info.stickerCount)}\``,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Channels**`),
      new TextDisplayBuilder().setContent(
        [
          `> **Text:** \`${formatNum(info.textChannels)}\``,
          `> **Voice:** \`${formatNum(info.voiceChannels)}\``,
          `> **Stage:** \`${formatNum(info.stageChannels)}\``,
          `> **Forum:** \`${formatNum(info.forumChannels)}\``,
          `> **Categories:** \`${formatNum(info.categories)}\``,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Security & Settings**`),
      new TextDisplayBuilder().setContent(
        [
          `> ${icons.shield} **Verification:** \`${info.verificationLevel}\``,
          `> **Explicit Filter:** \`${info.explicitFilter}\``,
          `> **2FA Requirement:** \`${info.mfaLevel}\``,
          info.vanityURL ? `> **Vanity URL:** \`${info.vanityURL}\`` : null,
        ]
          .filter(Boolean)
          .join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Branding**`),
      new TextDisplayBuilder().setContent(
        [
          `> **Icon:** ${info.hasIcon ? `${icons.tick} Set` : `${icons.cross} Not set`}`,
          `> **Banner:** ${info.hasBanner ? `${icons.tick} Set` : `${icons.cross} Not set`}`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Features**`),
      new TextDisplayBuilder().setContent(formatFeatures(info.features)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  const footer = requestedBy
    ? `-# Requested by **${requestedBy.globalName ?? requestedBy.username}**`
    : `-# Server information snapshot`;

  container.addTextDisplayComponents(new TextDisplayBuilder().setContent(footer));

  return container;
}
