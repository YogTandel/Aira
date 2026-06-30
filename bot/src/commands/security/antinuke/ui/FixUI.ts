import { icons } from '@/utils/icons';
import {
  ActionRowBuilder,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildAntinukeFixUI(user: any) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.utility} **Security Dashboard**`),
          new TextDisplayBuilder().setContent('> Use the dashboard to fix security issues:'),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('antinuke_fix_select')
          .setPlaceholder('Select an action to fix issues...')
          .addOptions([
            {
              label: 'Setup Verification',
              value: 'setup_verification',
              description: 'Create an Unverified role and setup verification',
            },
            {
              label: 'Fix Admin Roles',
              value: 'fix_admin_roles',
              description: 'Remove administrator permission from roles',
            },
            {
              label: 'Fix Bot Permissions',
              value: 'fix_bot_perms',
              description: 'Restrict dangerous bot permissions',
            },
            {
              label: 'Enable Antinuke',
              value: 'enable_antinuke',
              description: 'Enable Aira Antinuke system for protection',
            },
          ]),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
