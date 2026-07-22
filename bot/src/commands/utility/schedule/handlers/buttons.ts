import { CUSTOM_IDS } from '@/commands/utility/schedule/ui/ScheduleUI';
import { deleteAllUserReminders } from '@/reminders/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

export async function handleScheduleButton(interaction: any): Promise<boolean> {
  if (!interaction.isButton?.()) return false;
  const id = interaction.customId;
  if (id !== CUSTOM_IDS.deleteAllConfirm && id !== CUSTOM_IDS.deleteAllCancel) return false;

  try {
    if (id === CUSTOM_IDS.deleteAllCancel) {
      await interaction.update(buildSimpleReply(`${icons.info} Cancelled — nothing was deleted.`, true));
      return true;
    }

    const count = await deleteAllUserReminders(interaction.user.id);
    await interaction.update(
      buildSimpleReply(
        count ? `${icons.tick} Deleted **${count}** reminder(s).` : `${icons.info} You had no reminders to delete.`,
        true,
      ),
    );
  } catch (err) {
    logger.error(`[Schedule] button: ${(err as Error).message}`);
  }

  return true;
}
