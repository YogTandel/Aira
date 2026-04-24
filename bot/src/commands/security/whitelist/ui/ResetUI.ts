import { EmbedBuilder } from 'discord.js';
import { icons } from '@/utils/icons';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';

export function buildWhitelistResetUI(user: any, totalUsers = 0) {
  /**
   * FORMAT CATEGORIES (2 per line for cleaner UI)
   */
  const categories = PROTECTIONS.map((p) => p.label);

  const formattedCategories = [];
  for (let i = 0; i < categories.length; i += 2) {
    formattedCategories.push(
      `• ${categories[i]}${categories[i + 1] ? `   • ${categories[i + 1]}` : ''}`,
    );
  }

  /**
   * EMBED
   */
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Whitelist Reset`)
    .setDescription(
      `${icons.tick} **Reset Completed Successfully**\n\n` +
        `All whitelist data has been cleared across all protection categories.`,
    )
    .setColor('#1f2937')
    .addFields(
      {
        name: 'Summary',
        value:
          `- Removed Users/Roles: **${totalUsers}**\n` +
          `- Categories Cleared: **${PROTECTIONS.length}**`,
        inline: false,
      },
      {
        name: 'Affected Categories',
        value: formattedCategories.join('\n'),
        inline: false,
      },
    )
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  return {
    embeds: [embed],
  };
}
