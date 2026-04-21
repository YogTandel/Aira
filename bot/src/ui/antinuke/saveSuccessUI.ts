import { icons } from '@/utils/icons';
import { EmbedBuilder } from 'discord.js';

export function buildSaveSuccessEmbed(user: any, data: any) {
  return new EmbedBuilder()
    .setTitle(`${icons.shield} Settings Saved Successfully`)
    .setDescription(`${icons.tick} All antinuke settings are now active.`)
    .setColor(0x1f2937)
    .addFields(
      {
        name: 'Configuration Summary',
        value:
          `**Active Protections:** ${data.protections}/13\n` +
          `**System Status:** Enabled\n` +
          `**Extra Owners:** ${data.owners}\n` +
          `**Total Whitelisted:** ${data.whitelist}`,
      },
      {
        name: 'Next Steps',
        value:
          '• Your server is now protected\n' +
          '• Use `whitelist` to manage access\n' +
          '• Use `antinuke setup` anytime to edit',
      },
    )
    .setFooter({
      text: `Configured by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();
}
