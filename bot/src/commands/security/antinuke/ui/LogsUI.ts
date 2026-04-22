import { icons } from '@/utils/icons';
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

export function buildLogsSuccessUI(user: any, channel: any) {
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Antinuke Logs Configured`)
    .setDescription(`${icons.tick} Log system successfully configured.`)
    .setColor(0x1f2937)
    .addFields(
      {
        name: `${icons.logs} Log Channel`,
        value: `${channel}`,
        inline: true,
      },
      {
        name: 'Status',
        value: `${icons.tick} Active`,
        inline: true,
      },
      {
        name: 'What will be logged?',
        value:
          '- Punishments (ban/kick/timeout)\n' +
          '- Failed punishments\n' +
          '- Hierarchy warnings\n' +
          '- Suspicious activity alerts',
      },
      {
        name: 'Tip',
        value: '> Make sure the bot has permission to send messages in this channel.',
      },
    )
    .setFooter({
      text: `Configured by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  /**
   * BUTTONS (OPTIONAL UX)
   */
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel('View Channel')
      .setStyle(ButtonStyle.Link)
      .setURL(`https://discord.com/channels/${channel.guild.id}/${channel.id}`),
  );

  return {
    embed,
    components: [row],
  };
}
