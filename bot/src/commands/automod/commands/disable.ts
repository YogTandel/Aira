import { MessageFlags } from 'discord.js';
import { buildAutomodDisabledUI } from '@/commands/automod/ui/disable/DisabledUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildAutomodDisabledUI(interaction.client, interaction.guild, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  return message.reply({
    components: [buildAutomodDisabledUI(message.client, message.guild, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });
}
