import { SlashCommandBuilder } from 'discord.js';
import { sendStats } from '@/commands/stats/handler';

export const data = new SlashCommandBuilder()
  .setName('stats')
  .setDescription('Show bot statistics');

/**
 * Slash
 */
export async function execute(interaction: any) {
  return sendStats(interaction, 'stats');
}

/**
 * Prefix
 */
export async function executePrefix(message: any) {
  return sendStats(message, 'stats', true);
}
