import { MessageFlags } from 'discord.js';

import { buildTicketHelpUI } from '@/commands/ticket/ui/HelpUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';

export async function execute(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildTicketHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefix(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildTicketHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
