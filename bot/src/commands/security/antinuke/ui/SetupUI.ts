import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  EmbedBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';

export function buildAntinukeSetupUI(client: any, user: any, disabled = false) {
  const overview = PROTECTIONS.map(
    (p) => `${icons.tick} **${p.label}** - Limit: ${p.limit}, Punishment: ${p.punishment}`,
  ).join('\n');

  /**
   *  EMBED (THIS IS WHAT YOUR JSON USES)
   */
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Antinuke Interactive Setup`)
    .setDescription(`Configure your server's antinuke protection settings using the menu below.`)
    .setColor('#673ED7')
    .addFields(
      {
        name: 'System Status',
        value: `${icons.tick} Enabled`,
        inline: true,
      },
      {
        name: 'Active Protections',
        value: `${PROTECTIONS.length}/13 categories`,
        inline: true,
      },
      {
        name: 'Category Overview',
        value: overview,
      },
      {
        name: 'Instructions',
        value:
          '• Select a category from the dropdown to configure its settings\n' +
          '• Use the buttons below for quick actions\n' +
          '• Each category has its own limit and punishment setting\n' +
          '• **Limit 0**: Unlimited actions for whitelist users only\n' +
          '• **Limit 1-5**: Action limit applies to all users (including whitelist)',
      },
    )
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  /**
   *  DROPDOWN
   */
  const dropdown = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('antinuke_category')
      .setPlaceholder('Select a category to configure...')
      .setDisabled(disabled)
      .addOptions(
        PROTECTIONS.map((p) => ({
          label: `${p.label} Protection`,
          value: p.key,
          description: p.description,
        })),
      ),
  );

  /**
   *  BUTTONS
   */
  const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('antinuke_disable')
      .setLabel('Disable Antinuke')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(disabled),

    new ButtonBuilder()
      .setCustomId('antinuke_save')
      .setLabel('Save Settings')
      .setStyle(ButtonStyle.Success)
      .setDisabled(disabled),

    new ButtonBuilder()
      .setCustomId('antinuke_reset')
      .setLabel('Reset Settings')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(disabled),
  );

  return {
    embeds: [embed],
    components: [dropdown, buttons],
  };
}
