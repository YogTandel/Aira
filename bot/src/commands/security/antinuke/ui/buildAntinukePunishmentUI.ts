import { icons } from '@/utils/icons';
import { EmbedBuilder } from 'discord.js';

export function buildAntinukePunishmentUI(user: any, enabled: boolean) {
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle(`${icons.shield} Antinuke System`)
        .setDescription('Protect your server from nukes and raids')
        .setColor('#673ED7')

        .addFields(
          {
            name: 'Status',
            value: enabled ? `${icons.tick} Enabled` : `${icons.nothing} Disabled`,
          },
          {
            name: 'Available Commands',
            value: [
              '`antinuke setup` - Interactive setup with advanced configuration',
              '`antinuke logs [#channel]` - Setup logging channel',
              '`antinuke help` - Show help information',
              '`antinuke reset` - Reset all antinuke data (with confirmation)',
              '`whitelist <user/role>` - Manage whitelist settings',
              '`comeing soon...` - View action counts with interactive menu',
              '`extraowner` - Manage extra owners (server owner only)',
            ].join('\n'),
          },
        )

        .setFooter({
          text: `Requested by ${user.username}`,
          iconURL: user.displayAvatarURL(),
        })

        .setTimestamp(),
    ],
  };
}
