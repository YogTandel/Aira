import 'dotenv/config';
import { logger } from '@/utils/logger';
import { showBanner } from '@/utils/banner';
import { Client, GatewayIntentBits } from 'discord.js';
import { handlePrefix } from '@/handlers/prefixHandler';
import { loadCommands } from '@/handlers/commandHandler';
import { sendCommandLog, sendErrorLog, sendStartupLog } from '@/utils/webhookLogger';

// 🔥 Global error handlers
process.on('unhandledRejection', (err) => {
  sendErrorLog(err, 'Unhandled Rejection');
});

process.on('uncaughtException', (err) => {
  sendErrorLog(err, 'Uncaught Exception');
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const commands = loadCommands();

// 🔥 Ready event
client.once('clientReady', (client) => {
  showBanner();

  logger.info(`🌐 Serving ${client.guilds.cache.size} servers`);
  logger.log('success', `🤖 Logged in as ${client.user.tag}`);

  sendStartupLog(client);
});

// 🔥 Client-level error
client.on('error', (err) => {
  sendErrorLog(err, 'Client Error');
});

/**
 * Slash commands
 */
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.user.bot) return;

  const command = commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);

    logger.info(`Slash: ${interaction.commandName}`);

    await sendCommandLog({
      command: interaction.commandName,
      user: interaction.user,
      guild: interaction.guild ?? { name: 'DM', id: 'N/A' },
      channel: interaction.channel ?? { name: 'DM', id: 'N/A' },
      client,
    });
  } catch (err) {
    logger.error(`Slash error: ${interaction.commandName}`);
    sendErrorLog(err, `Slash: ${interaction.commandName}`);
  }
});

/**
 * Prefix commands
 */
client.on('messageCreate', async (message) => {
  handlePrefix(message, commands, client);
});

// 🔥 Login with error catch
client.login(process.env.TOKEN).catch((err) => {
  sendErrorLog(err, 'Login Failed');
});
