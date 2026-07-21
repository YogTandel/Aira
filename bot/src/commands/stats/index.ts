import { SlashCommandBuilder } from 'discord.js';
import { sendStats } from '@/commands/stats/handler';

// Developer-only; only ever invoked via prefix, so skip the global slash deploy to save a slot.
export const skipSlashDeploy = true;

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
