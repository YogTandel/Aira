import { buildHelpContainer } from '@/commands/help/ui/ui';
import { MessageFlags, SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder().setName('help').setDescription('Show all commands');

/**
 * slash version
 */
export async function execute(interaction: any) {
  const totalCommands = interaction.client.commands?.size || 0;

  return interaction.reply({
    components: [buildHelpContainer(interaction.client, totalCommands)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * prefix version
 */
export async function executePrefix(message: any) {
  const totalCommands = message.client.commands?.size || 0;

  return message.reply({
    components: [buildHelpContainer(message.client, totalCommands)],
    flags: MessageFlags.IsComponentsV2,
  });
}
