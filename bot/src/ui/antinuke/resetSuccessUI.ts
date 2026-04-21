import { icons } from '@/utils/icons';
import { EmbedBuilder } from 'discord.js';

export function buildResetSuccessEmbed(user: any, data: any) {
  return new EmbedBuilder()
    .setTitle(`${icons.autoplay} Settings Reset to Default`)
    .setDescription(`${icons.tick} All antinuke settings have been restored to default values.`)
    .setColor(0x4b5563) // slightly neutral gray (different from save)

    .addFields(
      {
        name: 'Reset Summary',
        value:
          `**Protections Reset:** ${data.protections}/13\n` +
          `**Default Limit:** 3\n` +
          `**Default Punishment:** Ban\n` +
          `**System Status:** Enabled`,
      },
      {
        name: 'What Changed',
        value:
          '• All limits restored to default\n' +
          '• All punishments set to **Ban**\n' +
          '• All protections re-enabled\n' +
          '• Custom configurations cleared',
      },
      {
        name: 'Next Steps',
        value:
          '• Review settings if needed\n' +
          '• Customize limits per category\n' +
          '• Use `antinuke setup` to fine-tune',
      },
    )

    .setFooter({
      text: `Reset by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();
}
