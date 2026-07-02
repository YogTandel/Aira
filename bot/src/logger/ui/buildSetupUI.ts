import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import type { LoggerGuildSettings } from '@/logger/types';
import { LOGGER_CHANNEL_META } from '@/logger/types';

function formatChannel(channelId: string | null) {
  return channelId ? `<#${channelId}>` : '`Not configured`';
}

function channelLines(settings: LoggerGuildSettings) {
  return LOGGER_CHANNEL_META.map(
    (meta) => `> ${meta.icon} **${meta.label}:** ${formatChannel(settings[meta.key])}`,
  ).join('\n');
}

export function buildLoggerSetupUI(
  client: any,
  guild: any,
  settings: LoggerGuildSettings,
  userAvatar?: string,
) {
  const icon =
    userAvatar || guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });
  const status = settings.enabled
    ? `${icons.tick} **Enabled**`
    : `${icons.cross} **Disabled**`;

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`- **${icons.logs} Logger System**`),
          new TextDisplayBuilder().setContent(`- **System Status:**\n> ${status}`),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **Log Channels Configuration:**'),
      new TextDisplayBuilder().setContent(channelLines(settings)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('-# Use the buttons below to configure your logging system'),
    );

  const buttons = settings.enabled
    ? new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('logger:setup_channel')
          .setLabel('Setup Channel')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('logger:remove_channel')
          .setLabel('Remove Channel')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('logger:auto_generate')
          .setLabel('Auto Generate')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('logger:disable')
          .setLabel('Disable')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId('logger:exit')
          .setLabel('Exit')
          .setStyle(ButtonStyle.Secondary),
      )
    : new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('logger:enable')
          .setLabel('Enable Logger')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('logger:disable')
          .setLabel('Disable Logger')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(!settings.enabled),
        new ButtonBuilder()
          .setCustomId('logger:exit')
          .setLabel('Exit')
          .setStyle(ButtonStyle.Secondary),
      );

  return {
    components: [container, buttons],
    flags: MessageFlags.IsComponentsV2,
  };
}

export function buildLoggerSetupPayload(
  client: any,
  guild: any,
  settings: LoggerGuildSettings,
  userAvatar?: string,
) {
  return buildLoggerSetupUI(client, guild, settings, userAvatar);
}

export const LOGGER_TEXT_CHANNEL_TYPES = [
  ChannelType.GuildText,
  ChannelType.GuildAnnouncement,
];
