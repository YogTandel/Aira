import { EmbedBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildWhitelistSuccessUI(user: any, message: string, extra?: string) {
  const embed = new EmbedBuilder()
    .setTitle(`${icons.tick} Whitelist Updated`)
    .setDescription(message)
    .setColor('#1f2937')
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  if (extra) {
    embed.addFields({
      name: 'Details',
      value: extra,
    });
  }

  return {
    embeds: [embed],
  };
}
