import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export function buildWhitelistViewResultUI(
  user: any,
  category: string,
  entries: any[] = [],
  totalCategories = 13,
) {
  const categoryLabel =
    category === 'all' ? 'ALL Categories' : `${category.toUpperCase()} Protection`;

  const list =
    entries.length > 0
      ? entries
          .map((e) =>
            e.type === 'role'
              ? `${icons.role} <@&${e.id}> (${e.name})`
              : `${icons.user} <@${e.id}> (${e.name})`,
          )
          .join('\n')
      : 'No users or roles whitelisted.';

  const hasEntries = entries.length > 0;

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Users / Roles Whitelisted**`),
          new TextDisplayBuilder().setContent(
            category === 'all'
              ? `> Showing users and roles whitelisted in **all ${totalCategories} categories**`
              : `> Showing whitelist for **${categoryLabel}**`,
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
        `- **${category === 'all' ? 'Global Whitelist' : categoryLabel} (${entries.length}):**\n${list}`,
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
          .setCustomId(`whitelist_remove_select_${category}`)
          .setPlaceholder(
            category === 'all' ? 'Remove from ALL categories...' : 'Remove from this category...',
          )
          .setMinValues(1)
          .setMaxValues(hasEntries ? Math.min(entries.length, 25) : 1)
          .setDisabled(!hasEntries)
          .addOptions(
            hasEntries
              ? entries.slice(0, 25).map((e) => ({
                  label: `${e.name} (${e.type})`,
                  value: String(e.id),
                  description: 'Remove from whitelist',
                  emoji: `${icons.trash}`,
                }))
              : [
                  {
                    label: 'No entries',
                    value: 'none',
                    description: 'Nothing to remove',
                  },
                ],
          ),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('whitelist_back_categories')
          .setLabel('Back')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji(`${icons.back}`),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
