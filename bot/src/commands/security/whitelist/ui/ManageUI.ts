import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';

export function buildWhitelistManageUI(
  user: any,
  target: any,
  current: string[] = [],
  action: 'add' | 'remove' = 'add',
  disabled = false,
) {
  /**
   * SAFE TARGET HANDLING
   */
  const isUser = target?.username;
  const isRole = target?.name && !target?.username;

  const targetMention = target
    ? isUser
      ? `<@${target.id}>`
      : `<@&${target.id}>`
    : '`No target provided`';

  const targetType = isUser ? 'User' : isRole ? 'Role' : 'Unknown';

  /**
   * STATUS LIST
   */
  const statusText = PROTECTIONS.map((p) => {
    const enabled = current.includes(p.key);
    return `${enabled ? icons.tick : icons.cross} **${p.label}**`;
  }).join('\n');

  /**
   * EMBED
   */
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Antinuke Whitelist`)
    .setDescription(`${action === 'add' ? 'Add' : 'Remove'} whitelist access for ${targetMention}`)
    .setColor('#1f2937')
    .setThumbnail(user.client?.user?.displayAvatarURL({ size: 512 }))
    .addFields(
      {
        name: ' ',
        value: 'Use the dropdown to toggle categories.',
      },
      {
        name: 'Target Info',
        value: `• Type: ${targetType}\n• ID: ${target?.id ?? 'N/A'}`,
        inline: true,
      },
      {
        name: 'Mode',
        value: action === 'add' ? 'Whitelist Add' : 'Whitelist Remove',
        inline: true,
      },
      {
        name: 'Current Whitelist Status',
        value: statusText || 'No categories enabled',
      },
    )
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  /**
   * DROPDOWN
   */
  const select = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(`wl_select_${target?.id ?? 'none'}_${action}`)
      .setPlaceholder(target ? 'Select categories to toggle...' : 'Select a target first')
      .setMinValues(1)
      .setMaxValues(PROTECTIONS.length)
      .setDisabled(disabled || !target)
      .addOptions(
        PROTECTIONS.map((p) => ({
          label: p.label,
          value: p.key,
          description: `Toggle ${p.label} protection`,
          default: current.includes(p.key),
        })),
      ),
  );

  /**
   * REMOVE ALL
   */
  const removeAll = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`wl_remove_all_${target?.id ?? 'none'}`)
      .setLabel('Remove All Whitelist')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(disabled || !target),
  );

  /**
   * ENABLE ALL
   */
  const enableAll = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`wl_enable_all_${target?.id ?? 'none'}`)
      .setLabel('Whitelist All Categories')
      .setStyle(ButtonStyle.Success)
      .setDisabled(disabled || !target),
  );

  /**
   * FINAL COMPONENT CONTROL
   */
  const components: ActionRowBuilder<any>[] = [select];

  if (action === 'add') {
    components.push(enableAll);
  }

  if (action === 'remove') {
    components.push(removeAll);
  }

  return {
    embeds: [embed],
    components,
  };
}
