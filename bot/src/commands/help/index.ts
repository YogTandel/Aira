import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder().setName('help').setDescription('Show all commands');

// 🔥 shared response
function getHelpMessage() {
  return new EmbedBuilder().setTitle('📖 Help Menu').setColor('#1C1F26').addFields(
    {
      name: '🛠️ Admin',
      value: '`/help` → Show help menu',
    },
    {
      name: '📘 General',
      value: '`/ping` → Ping command',
    },
  );
}

/**
 * slash version
 */
export async function execute(interaction: any) {
  return interaction.reply({
    embeds: [getHelpMessage()],
    flags: MessageFlags.Crossposted,
  });
}

/**
 * prefix version
 */
export async function executePrefix(message: any) {
  return message.reply({
    embeds: [getHelpMessage()],
  });
}
