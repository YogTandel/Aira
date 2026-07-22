import { CUSTOM_IDS } from '@/commands/utility/schedule/ui/ScheduleUI';
import { countUserReminders, createReminder, MAX_REMINDERS_PER_USER } from '@/reminders/db';
import { formatReminderDuration, parseReminderDuration } from '@/reminders/duration';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

export async function handleScheduleCreateModal(interaction: any): Promise<boolean> {
  if (!interaction.isModalSubmit?.()) return false;
  if (interaction.customId !== CUSTOM_IDS.createModal) return false;

  try {
    const title = interaction.fields.getTextInputValue(CUSTOM_IDS.createTitle).trim();
    const description = interaction.fields.getTextInputValue(CUSTOM_IDS.createDescription).trim();
    const durationInput = interaction.fields.getTextInputValue(CUSTOM_IDS.createDuration).trim();

    const ms = parseReminderDuration(durationInput);
    if (ms === null) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} "${durationInput}" isn't a valid time. Try something like \`30m\`, \`2h\`, \`1d2h\`, or \`6d\`.`,
          true,
        ),
      );
      return true;
    }

    const existingCount = await countUserReminders(interaction.user.id);
    if (existingCount >= MAX_REMINDERS_PER_USER) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} You already have ${MAX_REMINDERS_PER_USER} reminders — delete one before creating another.`,
          true,
        ),
      );
      return true;
    }

    const expiresAt = new Date(Date.now() + ms).toISOString();
    const reminder = await createReminder({
      userId: interaction.user.id,
      guildId: interaction.guildId ?? null,
      title,
      description,
      expiresAt,
    });

    await interaction.reply(
      buildSimpleReply(
        [
          `${icons.tick} **Reminder created!**`,
          '',
          `> **${reminder.title}**`,
          `> I'll DM you in **${formatReminderDuration(ms)}**.`,
          `-# ID: \`${reminder.id}\``,
        ].join('\n'),
        true,
      ),
    );
  } catch (err) {
    logger.error(`[Schedule] create modal: ${(err as Error).message}`);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Something went wrong.`, true));
    }
  }

  return true;
}
