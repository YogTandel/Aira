import 'dotenv/config';
import { logger } from '@/utils/logger';
import { showBanner } from '@/utils/banner';
import { Client, GatewayIntentBits } from 'discord.js';
import { loadCommands } from '@/handlers/commandHandler';
import { handlePrefix } from '@/handlers/prefixHandler';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const commands = loadCommands();

client.once('clientReady', (client) => {
  showBanner();

  logger.log('success', `🤖 Logged in as ${client.user.tag}`);
  logger.info(`🌐 Serving ${client.guilds.cache.size} servers`);
});

/**
 * Slash commands
 */
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
    logger.info(`Slash: ${interaction.commandName}`);
  } catch (err) {
    logger.error(`Slash error: ${interaction.commandName}`);
  }
});

/**
 * Prefix commands
 */
client.on('messageCreate', async (message) => {
  handlePrefix(message, commands);
});

client.login(process.env.TOKEN);
