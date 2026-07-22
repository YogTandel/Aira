import { ContainerBuilder, MessageFlags, TextDisplayBuilder, type Client } from 'discord.js';

import { deleteReminderById, getExpiredReminders, type ReminderRow } from '@/reminders/db';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

const POLL_MS = 30_000;

let interval: ReturnType<typeof setInterval> | null = null;

function buildReminderDm(reminder: ReminderRow) {
  const content = [
    `${icons.time} **Reminder: ${reminder.title}**`,
    '',
    reminder.description,
    '',
    `-# ID: \`${reminder.id}\` · Created ${new Date(reminder.createdAt).toLocaleString('en-US')}`,
  ].join('\n');

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content),
  );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2 as unknown as number,
  };
}

async function fireReminder(client: Client, reminder: ReminderRow) {
  try {
    const user = await client.users.fetch(reminder.userId).catch(() => null);
    if (user) {
      await user.send(buildReminderDm(reminder)).catch((err) => {
        logger.warn(`[Reminders] DM failed for ${reminder.userId}: ${(err as Error).message}`);
      });
    }
  } finally {
    await deleteReminderById(reminder.id);
  }
}

async function tick(client: Client) {
  try {
    const expired = await getExpiredReminders(new Date().toISOString());
    for (const reminder of expired) {
      try {
        await fireReminder(client, reminder);
      } catch (err) {
        logger.error(`[Reminders] failed to fire reminder ${reminder.id}: ${(err as Error).message}`);
      }
    }
  } catch (err) {
    logger.error(`[Reminders] tick failed: ${(err as Error).message}`);
  }
}

export function initReminderManager(client: Client) {
  void tick(client);

  if (interval) clearInterval(interval);
  interval = setInterval(() => void tick(client), POLL_MS);

  logger.info('✅ Reminder manager started');
}

export function stopReminderManager() {
  if (interval) {
    clearInterval(interval);
    interval = null;
  }
}
