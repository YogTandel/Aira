import { icons } from '@/utils/icons';
import { EmbedBuilder } from 'discord.js';

export function buildHierarchyWarning(user: any, member: any, type: string) {
  return new EmbedBuilder()
    .setTitle(`${icons.warn} Antinuke Failed`)
    .setColor(0xf59e0b)

    .setDescription(`${icons.cross} Unable to apply **${type}** punishment due to role hierarchy.`)

    .addFields(
      {
        name: 'Reason',
        value:
          'The target user has a higher or equal role than the bot.\n' +
          'Discord does not allow moderation in this case.',
      },
      {
        name: 'Fix Required',
        value:
          '• Move the bot role **above all admin roles**\n' +
          '• Ensure bot has proper permissions\n' +
          '• Re-run setup after fixing',
      },
      {
        name: 'Target User',
        value: `<@${member.id}>`,
        inline: true,
      },
    )

    .setFooter({
      text: `Antinuke System`,
    })
    .setTimestamp();
}
