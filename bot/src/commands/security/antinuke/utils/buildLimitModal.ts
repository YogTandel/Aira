import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';

export function buildLimitModal(key: string, label: string) {
  return new ModalBuilder()
    .setCustomId(`antinuke_limit_modal_${key}`)
    .setTitle(`Set Limit for ${label}`)
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('limit_input')
          .setLabel('Action Limit (0-5)') // ignore deprecation
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setPlaceholder('Enter number between 0-5')
          .setMinLength(1)
          .setMaxLength(1),
      ),
    );
}
