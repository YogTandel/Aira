import {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  type ModalSubmitInteraction,
} from 'discord.js';

import { setBirthday } from '@/profile/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const PROFILE_BIRTHDAY_MODAL_ID = 'profile_birthday_modal';

export function buildBirthdayModal(): ModalBuilder {
  return new ModalBuilder()
    .setCustomId(PROFILE_BIRTHDAY_MODAL_ID)
    .setTitle('Set your birthday')
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('day')
          .setLabel('Day (1-31)')
          .setStyle(TextInputStyle.Short)
          .setMaxLength(2)
          .setRequired(true),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('month')
          .setLabel('Month (1-12)')
          .setStyle(TextInputStyle.Short)
          .setMaxLength(2)
          .setRequired(true),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('year')
          .setLabel('Year (optional)')
          .setStyle(TextInputStyle.Short)
          .setMaxLength(4)
          .setRequired(false),
      ),
    );
}

export async function handleProfileBirthdayModal(
  interaction: ModalSubmitInteraction,
): Promise<boolean> {
  if (interaction.customId !== PROFILE_BIRTHDAY_MODAL_ID) return false;
  if (!interaction.guildId) return true;

  const day = Number(interaction.fields.getTextInputValue('day'));
  const month = Number(interaction.fields.getTextInputValue('month'));
  const yearRaw = interaction.fields.getTextInputValue('year');
  const year = yearRaw ? Number(yearRaw) : null;

  if (!Number.isInteger(day) || day < 1 || day > 31) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Day must be a number between 1 and 31.`, true));
    return true;
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Month must be a number between 1 and 12.`, true));
    return true;
  }
  if (year !== null && (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear())) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Enter a valid year, or leave it blank.`, true));
    return true;
  }

  await setBirthday(interaction.guildId, interaction.user.id, day, month, year);

  await interaction.reply(buildSimpleReply(`${icons.tick} Your birthday has been saved.`, true));
  return true;
}
