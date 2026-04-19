import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  EmbedBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';

export default function buildAntinukeCategoryUI(client: any, user: any, key: string) {
  const data = PROTECTIONS.find((p) => p.key === key);
  if (!data) return {};

  /**
   * EMBED
   */
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Antinuke Setup - ${data.label}`)
    .setDescription(`Configure settings for **${data.label}** protection`)
    .setColor('#673ED7')
    .addFields(
      { name: 'Status', value: `${icons.tick} Enabled`, inline: true },
      { name: 'Action Limit', value: `${data.limit}`, inline: true },
      { name: 'Punishment', value: data.punishment, inline: true },
      { name: 'Whitelisted Users/Roles', value: `${icons.users} 0 entries`, inline: true },
      {
        name: 'Protection Description',
        value: `Protects against unauthorized ${data.description}`,
      },
      {
        name: `${icons.clipboard} Limit System`,
        value:
          '- **Limit = 0**: Whitelist users have unlimited actions (no punishment)\n' +
          '- **Limit = 1-5**: All users (including whitelist) can perform that many actions before punishment\n',
      },
      {
        name: `${icons.example} Examples:`,
        value:
          '- **Limit 0**: Whitelist users can ban unlimited members, non-whitelist get punished immediately\n' +
          '- **Limit 2**: Everyone can ban 2 members, 3rd ban triggers punishment\n' +
          '- **Limit 1**: Everyone can ban 1 member, 2nd ban triggers punishment',
      },
    )
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  /**
   * BUTTONS (TOP)
   */
  const buttonsTop = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`antinuke_disable_${key}`)
      .setLabel('Disable')
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId(`antinuke_limit_${key}`)
      .setLabel('Edit Limit')
      .setStyle(ButtonStyle.Secondary),
  );

  /**
   * PUNISHMENT DROPDOWN
   */
  const punishment = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(`antinuke_punishment_${key}`)
      .setPlaceholder('Select punishment type...')
      .addOptions([
        { label: 'Ban', value: 'ban', description: 'Ban user' },
        { label: 'Kick', value: 'kick', description: 'Kick user' },
        { label: 'Mute', value: 'mute', description: 'Timeout user' },
      ]),
  );

  /**
   * BACK BUTTON
   */
  const back = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('antinuke_back')
      .setLabel('Back to Main Menu')
      .setStyle(ButtonStyle.Secondary),
  );

  return {
    embeds: [embed],
    components: [buttonsTop, punishment, back],
  };
}
