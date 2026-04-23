import { icons } from '@/utils/icons';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';
import { ActionRowBuilder, StringSelectMenuBuilder, EmbedBuilder } from 'discord.js';

export function buildWhitelistViewUI(user: any) {
  /**
   * EMBED
   */
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Whitelisted Users / Roles`)
    .setDescription(
      `Select a category from the dropdown below to view whitelisted users and roles.`,
    )
    .setColor('#1f2937')
    .addFields({
      name: 'Instructions',
      value: [
        '- Select **All Categories** to view everything',
        '- Select a specific category to filter',
        '- Use future controls to remove entries',
        '- Pagination will appear automatically',
        '- This panel may timeout after inactivity',
      ].join('\n'),
    })
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  /**
   * DROPDOWN OPTIONS
   */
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

  /**
   * SELECT MENU
   */
  const select = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('whitelist_view_select')
      .setPlaceholder('Select a category...')
      .setMinValues(1)
      .setMaxValues(1)
      .addOptions(options),
  );

  return {
    embeds: [embed],
    components: [select],
  };
}
