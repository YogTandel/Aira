import { icons } from '@/utils/icons';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const roles = guild.roles.cache;

  /**
   *  SCAN
   */
  const adminRoles = roles.filter((r: any) => r.permissions.has('Administrator') && !r.managed);

  const botRoles = roles.filter(
    (r: any) => r.permissions.has('Administrator') && r.members.some((m: any) => m.user.bot),
  );

  const unverified = roles.find((r: any) => r.name.toLowerCase().includes('unverified'));

  /**
   *  BUILD OUTPUT
   */
  const dangerous = [];
  if (!unverified) {
    dangerous.push('- Unverified role is not setup, verification cannot work without it.');
  }

  const adminList = adminRoles.size > 0 ? adminRoles.map((r: any) => `- ${r}`).join('\n') : 'None';

  const botList = botRoles.size > 0 ? botRoles.map((r: any) => `- ${r}`).join('\n') : 'None';

  /**
   *  EMBED
   */
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Security Scan Results`)
    .setDescription('Below are the security issues found in your server:')
    .setColor('#673ED7')

    .addFields(
      {
        name: 'Dangerous and should be fixed',
        value: dangerous.length ? dangerous.join('\n') : `No issues found ${icons.tick}`,
      },
      {
        name: 'Roles with administrator permission',
        value: adminList,
      },
      {
        name: 'Bot roles with dangerous permissions',
        value: botList,
      },
      {
        name: 'Recommendations',
        value:
          '• Remove administrator permissions\n' +
          '• Review bot permissions\n' +
          '• Setup verification role\n' +
          '• Enable Antinuke',
      },
      {
        name: `${icons.locked} Antinuke Status`,
        value: `Enabled | Use \`antinuke enable\``,
      },
    )

    .setFooter({
      text: `Requested by ${interaction.user.username}`,
      iconURL: interaction.user.displayAvatarURL(),
    });

  /**
   *  BUTTON
   */
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('antinuke_fix')
      .setLabel('Fix Issues')
      .setStyle(ButtonStyle.Primary),
  );

  return interaction.reply({
    embeds: [embed],
    components: [row],
  });
}

export async function executePrefix(message: any) {
  const guild = message.guild;
  const roles = guild.roles.cache;

  /**
   *  SCAN
   */
  const adminRoles = roles.filter((r: any) => r.permissions.has('Administrator') && !r.managed);

  const botRoles = roles.filter(
    (r: any) => r.permissions.has('Administrator') && r.members.some((m: any) => m.user.bot),
  );

  const unverified = roles.find((r: any) => r.name.toLowerCase().includes('unverified'));

  /**
   *  BUILD OUTPUT
   */
  const dangerous = [];
  if (!unverified) {
    dangerous.push('- Unverified role is not setup, verification cannot work without it.');
  }

  const adminList = adminRoles.size > 0 ? adminRoles.map((r: any) => `- ${r}`).join('\n') : 'None';

  const botList = botRoles.size > 0 ? botRoles.map((r: any) => `- ${r}`).join('\n') : 'None';

  /**
   *  EMBED
   */
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Security Scan Results`)
    .setDescription('Below are the security issues found in your server:')
    .setColor('#673ED7')

    .addFields(
      {
        name: 'Dangerous and should be fixed',
        value: dangerous.length ? dangerous.join('\n') : `No issues found ${icons.tick}`,
      },
      {
        name: 'Roles with administrator permission',
        value: adminList,
      },
      {
        name: 'Bot roles with dangerous permissions',
        value: botList,
      },
      {
        name: 'Recommendations',
        value:
          '• Remove administrator permissions\n' +
          '• Review bot permissions\n' +
          '• Setup verification role\n' +
          '• Enable Antinuke',
      },
      {
        name: `${icons.locked} Antinuke Status`,
        value: `Enabled | Use \`antinuke enable\``,
      },
    )

    .setFooter({
      text: `Requested by ${message.author.username}`,
      iconURL: message.author.displayAvatarURL(),
    });

  /**
   *  BUTTON
   */
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('antinuke_fix')
      .setLabel('Fix Issues')
      .setStyle(ButtonStyle.Primary),
  );

  return message.reply({
    embeds: [embed],
    components: [row],
  });
}
