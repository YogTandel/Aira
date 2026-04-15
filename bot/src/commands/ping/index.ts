import { SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder().setName('ping').setDescription('Ping Command');

export async function execute(interaction: any) {
  await interaction.reply('🏓 Pong!');
}

/**
 * prefix version
 */
export async function executePrefix(message: any) {
  await message.reply('🏓 Pong!');
}
