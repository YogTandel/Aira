import { icons } from '@/utils/icons';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';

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

export function buildNotImplementedUI(user: any) {
  const embed = new EmbedBuilder()
    .setTitle(`${icons.warn} Feature Not Ready`)
    .setDescription(`This command is not implemented yet.`)
    .setColor(0x1f2937)
    .addFields({
      name: 'Status',
      value: 'Currently under development',
    })
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  return {
    embeds: [embed],
  };
}

export function buildNoPermissionUI(user: any) {
  const embed = new EmbedBuilder()
    .setTitle(`${icons.cross} Access Denied`)
    .setDescription(`You are not allowed to use this command.`)
    .setColor(0x1f2937)
    .addFields(
      {
        name: 'Reason',
        value: '• Your role is higher than the bot\n' + '• OR you lack required permissions\n',
      },
      {
        name: 'How to fix',
        value: '• Move the bot role above your role\n' + '• OR ask server admin for access\n',
      },
    )
    .setFooter({
      text: `User: ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel('Why this happens?')
      .setStyle(ButtonStyle.Secondary)
      .setCustomId('antinuke_perm_info'),
  );

  return {
    embeds: [embed],
    components: [row],
  };
}
