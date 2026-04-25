import { MessageFlags } from 'discord.js';
import { buildJailHelpUI } from '@/commands/security/jail/ui/HelpUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildJailHelpUI(interaction.client, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  return message.reply({
    components: [buildJailHelpUI(message.client, message.author)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}
