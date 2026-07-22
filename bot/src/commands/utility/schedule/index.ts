import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { buildScheduleMenuUI } from '@/commands/utility/schedule/ui/ScheduleUI';

export const aliases = ['remind', 'reminder', 'reminders'];

export const data = new SlashCommandBuilder()
  .setName('schedule')
  .setDescription('Create reminders — I will DM you when it is time');

export async function execute(interaction: any) {
  await interaction.reply(buildScheduleMenuUI());
}

export async function executePrefix(message: any) {
  const ui = buildScheduleMenuUI();
  await message.reply({ components: ui.components, flags: MessageFlags.IsComponentsV2 });
}
