import { MessageFlags } from 'discord.js';

import { buildLastFmHelpUI } from '@/commands/lastfm/ui';

export async function execute(interaction: any) {
  await interaction.reply({
    components: [buildLastFmHelpUI(interaction.client, interaction.guild)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefix(message: any) {
  await message.reply({
    components: [buildLastFmHelpUI(message.client, message.guild)],
    flags: MessageFlags.IsComponentsV2,
  });
}
