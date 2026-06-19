import 'dotenv/config';
import { Client, GatewayIntentBits } from 'discord.js';

import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { registerEvents } from '@/events';
import { initSentry, Sentry } from '@/lib/sentry';
import { sendErrorLog } from '@/utils/webhookLogger';
import { handleReady } from '@/handlers/readyHandler';
import { handlePrefix } from '@/handlers/prefixHandler';
import { loadCommands } from '@/handlers/commandHandler';
import { createShutdownHandler } from '@/utils/shutdown';
import { handleMention } from '@/handlers/mentionHandler';
import { createInteractionHandler } from '@/handlers/interactionHandler';
import { handleGuildCreate, handleGuildDelete } from '@/handlers/guildLifecycleHandler';

initSentry();

process.on('unhandledRejection', (err) => {
  sendErrorLog(err, 'Unhandled Rejection');
  Sentry.captureException(err);
});

process.on('uncaughtException', (err) => {
  sendErrorLog(err, 'Uncaught Exception');
  Sentry.captureException(err);
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent,
  ],
});

const commands = loadCommands();
(client as any).commands = commands;

let totalSubcommands = 0;
for (const cmd of commands.values()) {
  const json = cmd.data?.toJSON?.();
  const options = (json?.options ?? []) as any[];

  for (const opt of options) {
    if (opt.type === 1) totalSubcommands++;

    if (opt.type === 2 && opt.options) {
      for (const sub of opt.options) {
        if (sub.type === 1) totalSubcommands++;
      }
    }
  }
}

logger.info(
  `📦 Loaded ${commands.size} commands (${totalSubcommands} subcommands | ${
    commands.size + totalSubcommands
  } total)`,
);

registerEvents(client);

client.once('clientReady', handleReady);

client.on('error', (err) => {
  sendErrorLog(err, 'Client Error');
  Sentry.captureException(err);
});

client.on('interactionCreate', createInteractionHandler(commands, client));

client.on('messageCreate', async (message) => {
  handlePrefix(message, commands, client);
  handleMention(message, client);
});

client.on('guildCreate', (guild) => handleGuildCreate(client, guild));
client.on('guildDelete', (guild) => handleGuildDelete(client, guild));

const shutdown = createShutdownHandler(client);

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

client.login(env.TOKEN).catch((err) => {
  Sentry.captureException(err);
  sendErrorLog(err, 'Login Failed');
});
