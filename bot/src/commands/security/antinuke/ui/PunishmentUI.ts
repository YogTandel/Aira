import { icons } from '@/utils/icons';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildAntinukePunishmentUI(user: any, enabled: boolean) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Antinuke System**`),
          new TextDisplayBuilder().setContent('> Protect your server from nukes and raids'),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `- **Status:** ${enabled ? `${icons.tick} Enabled` : `${icons.nothing} Disabled`}`,
      ),
      new TextDisplayBuilder().setContent(
        [
          '- **Available Commands:**',
          '`antinuke setup` - Interactive setup with advanced configuration',
          '`antinuke logs [#channel]` - Setup logging channel',
          '`antinuke help` - Show help information',
          '`antinuke reset` - Reset all antinuke data (with confirmation)',
          '`whitelist <user/role>` - Manage whitelist settings',
          '`comeing soon...` - View action counts with interactive menu',
          '`extraowner` - Manage extra owners (server owner only)',
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}

export function buildNotImplementedUI(user: any) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.warn} **Feature Not Ready**`),
          new TextDisplayBuilder().setContent('> This command is not implemented yet.'),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **Status:** Currently under development'),
      new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}

export function buildNoPermissionUI(user: any) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.cross} **Access Denied**`),
          new TextDisplayBuilder().setContent('> You are not allowed to use this command.'),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          '- **Reason:**',
          '• Your role is higher than the bot',
          '• OR you lack required permissions',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        [
          '- **How to fix:**',
          '• Move the bot role above your role',
          '• OR ask server admin for access',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(`-# User: <@${user.id}>`),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel('Why this happens?')
          .setStyle(ButtonStyle.Secondary)
          .setCustomId('antinuke_perm_info'),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
