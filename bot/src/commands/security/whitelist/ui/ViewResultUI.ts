import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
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

  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Users / Roles Whitelisted`)
    .setDescription(
      category === 'all'
        ? `Showing users and roles whitelisted in **all ${totalCategories} categories**`
        : `Showing whitelist for **${categoryLabel}**`,
    )
    .setColor('#1f2937')
    .addFields({
      name: `${category === 'all' ? 'Global Whitelist' : categoryLabel} (${entries.length})`,
      value: list,
    })
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  const hasEntries = entries.length > 0;

  const removeSelect = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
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
  );

  const backButton = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('whitelist_back_categories')
      .setLabel('Back')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(`${icons.back}`),
  );

  return {
    embeds: [embed],
    components: [removeSelect, backButton],
  };
}
