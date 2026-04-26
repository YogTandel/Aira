import { getBotProfile } from '@/utils/getBotProfile';
import { buildHelpContainer } from '@/commands/help/ui/ui';
import { MessageFlags, SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder().setName('help').setDescription('Show all commands');

/**
 * SLASH VERSION
 */
export async function execute(interaction: any) {
  const totalCommands = interaction.client.commands?.size || 0;

  const profile = await getBotProfile(interaction.guildId);

  return interaction.reply({
    components: buildHelpContainer(interaction.client, totalCommands, profile),
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX VERSION
 */
export async function executePrefix(message: any) {
  const totalCommands = message.client.commands?.size || 0;

  const profile = await getBotProfile(message.guildId);

  return message.reply({
    components: buildHelpContainer(message.client, totalCommands, profile),
    flags: MessageFlags.IsComponentsV2,
  });
}
