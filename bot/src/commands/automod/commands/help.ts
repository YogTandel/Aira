import { MessageFlags } from 'discord.js';
import { buildAutomodHelpUI } from '@/commands/automod/ui/HelpUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildAutomodHelpUI(interaction.client, interaction.guild, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  return message.reply({
    components: [buildAutomodHelpUI(message.client, message.guild, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });
}
