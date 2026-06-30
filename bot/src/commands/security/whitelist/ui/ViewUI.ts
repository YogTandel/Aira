import { icons } from '@/utils/icons';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';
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

export function buildWhitelistViewUI(user: any) {
  const options = [
    {
      label: 'All Categories',
      value: 'all',
      description: 'View all whitelisted users and roles',
      emoji: `${icons.website}`,
    },
    ...PROTECTIONS.map((p) => ({
      label: `${p.label} Protection`,
      value: p.key,
      description: `View whitelist for ${p.label}`,
      emoji: `${icons.shield}`,
    })),
  ];

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Whitelisted Users / Roles**`),
          new TextDisplayBuilder().setContent(
            `> Select a category from the dropdown below to view whitelisted users and roles.`,
          ),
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
          '- **Instructions:**',
          '- Select **All Categories** to view everything',
          '- Select a specific category to filter',
          '- Use future controls to remove entries',
          '- Pagination will appear automatically',
          '- This panel may timeout after inactivity',
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('whitelist_view_select')
          .setPlaceholder('Select a category...')
          .setMinValues(1)
          .setMaxValues(1)
          .addOptions(options),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
