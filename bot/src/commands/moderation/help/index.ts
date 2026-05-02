import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { buildModerationHelpUI } from '@/commands/moderation/help/ui/HelpUI';

export const data = new SlashCommandBuilder()
  .setName('moderation')
  .setDescription('Moderation help menu, shows all moderation commands list');

/**
 * SLASH
 */
export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildModerationHelpUI(interaction.client, interaction.guild, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  return message.reply({
    components: [buildModerationHelpUI(message.client, message.guild, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });
}
