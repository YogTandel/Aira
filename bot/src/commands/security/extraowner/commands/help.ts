import { MessageFlags } from 'discord.js';
import { buildExtraOwnerHelpUI } from '@/commands/security/extraowner/ui/HelpUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildExtraOwnerHelpUI(interaction.client, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  return message.reply({
    components: [buildExtraOwnerHelpUI(message.client, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });
}
