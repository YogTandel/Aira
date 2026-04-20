import { icons } from '@/utils/icons';
import { EmbedBuilder } from 'discord.js';

export function buildAntinukeStatusUI(user: any, enabled: boolean) {
  const statusText = enabled ? `${icons.tick} Enabled` : `${icons.nothing} Disabled`;

  return {
    embeds: [
      new EmbedBuilder()
        .setTitle(`${icons.shield} Antinuke System`)
        .setDescription(`Protect your server from nukes and raids`)
        .setColor(enabled ? 0x22c55e : 0xef4444)
        .addFields(
          {
            name: 'Status',
            value: statusText,
          },
          {
            name: 'Available Commands',
            value: [
              '`antinuke setup` - Interactive setup',
              '`antinuke logs [#channel]` - Setup logs',
              '`antinuke help` - Help menu',
              '`antinuke reset` - Reset config',
              '`whitelist <user/role>` - Manage whitelist',
              '`extraowner` - Manage owners',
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
