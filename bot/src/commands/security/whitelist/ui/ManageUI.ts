import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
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
  if (!target || !target.id) {
    throw new Error('Whitelist UI: target is missing or invalid');
  }

  const isUser = target?.username;
  const isRole = target?.name && !target?.username;

  const targetMention = isUser ? `${icons.user} <@${target.id}>` : `${icons.role} <@&${target.id}>`;

  const targetType = isUser ? 'User' : isRole ? 'Role' : 'Unknown';

  const statusText = PROTECTIONS.map((p) => {
    const enabled = current.includes(p.key);
    return `${enabled ? icons.tick : icons.cross} **${p.label}**`;
  }).join('\n');

  const selectId = `wl_select_${target.id}_${action}`;
  const removeAllId = `wl_remove_all_${target.id}`;
  const enableAllId = `wl_enable_all_${target.id}`;

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Antinuke Whitelist**`),
          new TextDisplayBuilder().setContent(
            `> ${action === 'add' ? 'Add' : 'Remove'} whitelist access for ${targetMention}`,
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            user.client?.user?.displayAvatarURL({ size: 512 }) ||
              user.displayAvatarURL({ size: 512 }),
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('> Use the dropdown to toggle categories.'),
      new TextDisplayBuilder().setContent(
        [
          `- **Target Info:**`,
          `• Type: ${targetType}`,
          `• ID: ${target.id}`,
          `- **Mode:** ${action === 'add' ? 'Whitelist Add' : 'Whitelist Remove'}`,
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        `- **Current Whitelist Status:**\n${statusText || 'No categories enabled'}`,
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(selectId)
          .setPlaceholder('Select categories to toggle...')
          .setMinValues(1)
          .setMaxValues(PROTECTIONS.length)
          .setDisabled(disabled)
          .addOptions(
            PROTECTIONS.map((p) => ({
              label: p.label,
              value: p.key,
              description: `Toggle ${p.label} protection`,
              default: current.includes(p.key),
            })),
          ),
      ),
    );

  if (action === 'add') {
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(enableAllId)
          .setLabel('Whitelist All Categories')
          .setStyle(ButtonStyle.Success)
          .setDisabled(disabled),
      ),
    );
  }

  if (action === 'remove') {
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(removeAllId)
          .setLabel('Remove All Whitelist')
          .setStyle(ButtonStyle.Danger)
          .setDisabled(disabled),
      ),
    );
  }

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
