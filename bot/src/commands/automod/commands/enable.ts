import { MessageFlags } from 'discord.js';
import { buildAutomodEnabledUI } from '@/commands/automod/ui/enable/EnabledUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildAutomodEnabledUI(interaction.client, interaction.guild, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  return message.reply({
    components: [buildAutomodEnabledUI(message.client, message.guild, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });
}
