import {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import {
  buildScheduleDeleteMenuUI,
  buildScheduleDeleteAllConfirmUI,
  buildScheduleListUI,
  CUSTOM_IDS,
} from '@/commands/utility/schedule/ui/ScheduleUI';
import { deleteUserReminder, listUserReminders } from '@/reminders/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

export async function handleScheduleMenuSelect(interaction: any): Promise<boolean> {
  if (!interaction.isStringSelectMenu?.()) return false;
  if (interaction.customId !== CUSTOM_IDS.menu) return false;

  const choice = interaction.values[0];

  try {
    if (choice === 'create') {
      const modal = new ModalBuilder()
        .setCustomId(CUSTOM_IDS.createModal)
        .setTitle('Create a Reminder')
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId(CUSTOM_IDS.createTitle)
              .setLabel('Name')
              .setStyle(TextInputStyle.Short)
              .setMinLength(3)
              .setMaxLength(100)
              .setRequired(true),
          ),
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId(CUSTOM_IDS.createDescription)
              .setLabel('What should I remind you about?')
              .setStyle(TextInputStyle.Paragraph)
              .setMinLength(3)
              .setMaxLength(500)
              .setRequired(true),
          ),
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId(CUSTOM_IDS.createDuration)
              .setLabel('When? (e.g. 1d2h, 30m, 6d)')
              .setStyle(TextInputStyle.Short)
              .setPlaceholder('1d2h30m')
              .setMaxLength(20)
              .setRequired(true),
          ),
        );
      await interaction.showModal(modal);
      return true;
    }

    if (choice === 'delete') {
      const reminders = await listUserReminders(interaction.user.id);
      await interaction.update(buildScheduleDeleteMenuUI(reminders));
      return true;
    }

    if (choice === 'deleteall') {
      await interaction.update(buildScheduleDeleteAllConfirmUI());
      return true;
    }

    if (choice === 'list') {
      const reminders = await listUserReminders(interaction.user.id);
      await interaction.update(buildScheduleListUI(reminders));
      return true;
    }
  } catch (err) {
    logger.error(`[Schedule] menu select: ${(err as Error).message}`);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Something went wrong.`, true));
    }
  }

  return true;
}

export async function handleScheduleDeleteSelect(interaction: any): Promise<boolean> {
  if (!interaction.isStringSelectMenu?.()) return false;
  if (interaction.customId !== CUSTOM_IDS.deleteSelect) return false;

  try {
    const id = interaction.values[0];
    const deleted = await deleteUserReminder(interaction.user.id, id);

    await interaction.update(
      buildSimpleReply(
        deleted ? `${icons.tick} Reminder deleted.` : `${icons.cross} That reminder no longer exists.`,
        true,
      ),
    );
  } catch (err) {
    logger.error(`[Schedule] delete select: ${(err as Error).message}`);
  }

  return true;
}
