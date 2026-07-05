import { MessageFlags } from 'discord.js';

import { buildF1HelpUI } from '@/commands/f1/ui/HelpUI';
import { getGuildPrefix } from '@/utils/getGuildPrefix';

export async function execute(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  return interaction.reply({
    components: [buildF1HelpUI(prefix)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefix(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  return message.reply({
    components: [buildF1HelpUI(prefix)],
    flags: MessageFlags.IsComponentsV2,
  });
}
