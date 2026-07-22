import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import type { ReminderRow } from '@/reminders/db';
import { formatReminderDuration } from '@/reminders/duration';
import { icons } from '@/utils/icons';

export const CUSTOM_IDS = {
  menu: 'schedule_menu',
  deleteSelect: 'schedule_delete_select',
  deleteAllConfirm: 'schedule_deleteall_confirm',
  deleteAllCancel: 'schedule_deleteall_cancel',
  createModal: 'schedule_create_modal',
  createTitle: 'schedule_create_title',
  createDescription: 'schedule_create_description',
  createDuration: 'schedule_create_duration',
} as const;

export function buildScheduleMenuUI() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(CUSTOM_IDS.menu)
    .setPlaceholder('What do you want to do?')
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel('Create Schedule')
        .setDescription('Set up a new reminder')
        .setEmoji('📝')
        .setValue('create'),
      new StringSelectMenuOptionBuilder()
        .setLabel('Delete Schedule')
        .setDescription('Remove one of your reminders')
        .setEmoji('🗑️')
        .setValue('delete'),
      new StringSelectMenuOptionBuilder()
        .setLabel('Delete All Schedules')
        .setDescription('Remove every reminder you have')
        .setEmoji('⚠️')
        .setValue('deleteall'),
      new StringSelectMenuOptionBuilder()
        .setLabel('List All Schedules')
        .setDescription('Show all of your reminders')
        .setEmoji('📋')
        .setValue('list'),
    );

  const container = new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `${icons.time} **Reminders**\n\n> Set up a reminder and I'll DM you when it's time.`,
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu));

  return { components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral };
}

function timeRemainingLabel(expiresAt: string): string {
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 'due now';
  return `in ${formatReminderDuration(ms)}`;
}

export function buildScheduleListUI(reminders: ReminderRow[]) {
  const lines = reminders.length
    ? reminders.map(
        (r) => `> **${r.title}** — ${timeRemainingLabel(r.expiresAt)}\n> ${icons.info} \`${r.id}\` · ${r.description}`,
      )
    : ['> You have no reminders set.'];

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`${icons.time} **Your Reminders**`, '', ...lines].join('\n'),
    ),
  );

  return { components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral };
}

export function buildScheduleDeleteMenuUI(reminders: ReminderRow[]) {
  if (!reminders.length) {
    const container = new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`${icons.cross} You have no reminders to delete.`),
    );
    return { components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral };
  }

  const menu = new StringSelectMenuBuilder()
    .setCustomId(CUSTOM_IDS.deleteSelect)
    .setPlaceholder('Choose a reminder to delete')
    .addOptions(
      reminders.slice(0, 25).map((r) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(r.title.slice(0, 100))
          .setDescription(`Due ${timeRemainingLabel(r.expiresAt)}`.slice(0, 100))
          .setValue(r.id),
      ),
    );

  const container = new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`${icons.time} **Delete a Reminder**\n\n> Pick which one to remove.`),
    )
    .addActionRowComponents(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu));

  return { components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral };
}

export function buildScheduleDeleteAllConfirmUI() {
  const container = new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `${icons.warn} **Delete all your reminders?**\n\n> This cannot be undone.`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(CUSTOM_IDS.deleteAllConfirm)
          .setLabel('Delete All')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId(CUSTOM_IDS.deleteAllCancel)
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Secondary),
      ),
    );

  return { components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral };
}
