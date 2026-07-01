import 'dotenv/config';
import { Client, GatewayDispatchEvents, GatewayIntentBits } from 'discord.js';

import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { registerEvents } from '@/events';
import { initSentry, Sentry } from '@/lib/sentry';
import { sendErrorLog } from '@/utils/webhookLogger';
import { handleReady } from '@/handlers/readyHandler';
import { handlePrefix } from '@/handlers/prefixHandler';
import { handleMusicPanelMessage } from '@/music/handlers/panelMessage';
import { loadCommands } from '@/handlers/commandHandler';
import { createShutdownHandler } from '@/utils/shutdown';
import { handleMention } from '@/handlers/mentionHandler';
import { handleAfkMessage } from '@/handlers/afkHandler';
import { cacheSentMessage } from '@/utils/snipeCache';
import { createInteractionHandler } from '@/handlers/interactionHandler';
import { handleGuildCreate, handleGuildDelete } from '@/handlers/guildLifecycleHandler';
import { setupRiffy } from '@/music/riffyClient';
import { registerMusicEvents } from '@/music/events';
import { registerMusicVoiceMonitor } from '@/music/voiceMonitor';
import { initMusicard } from '@/music/musicardRender';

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
    GatewayIntentBits.AutoModerationConfiguration,
    GatewayIntentBits.AutoModerationExecution,
  ],
});

initMusicard();
setupRiffy(client);
registerMusicEvents(client);
registerMusicVoiceMonitor(client);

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
  if (await handleMusicPanelMessage(message, client)) return;
  handlePrefix(message, commands, client);
  handleMention(message, client);
  handleAfkMessage(message);

  // Cache every non-bot guild message for the snipe command
  // (handles uncached deletes — messages deleted before discord.js cached them)
  if (!message.author?.bot && message.guild) {
    const hasContent = message.content?.length > 0;
    const hasAttachments = message.attachments?.size > 0;
    const hasStickers = message.stickers?.size > 0;
    if (hasContent || hasAttachments || hasStickers) {
      cacheSentMessage({
        messageId: message.id,
        content: message.content || '',
        authorId: message.author.id,
        authorTag: message.author.tag,
        authorAvatar: message.author.displayAvatarURL({ size: 128 }),
        timestamp: Date.now(),
        channelId: message.channel.id,
        guildId: message.guild.id,
        attachments: message.attachments.map((att: any) => ({
          url: att.url,
          name: att.name || 'file',
        })),
      });
    }
  }
});

client.on('guildCreate', (guild) => handleGuildCreate(client, guild));
client.on('guildDelete', (guild) => handleGuildDelete(client, guild));

client.on('raw', (packet) => {
  if (
    ![GatewayDispatchEvents.VoiceStateUpdate, GatewayDispatchEvents.VoiceServerUpdate].includes(
      packet.t as GatewayDispatchEvents,
    )
  ) {
    return;
  }

  (client as any).riffy?.updateVoiceState(packet);
});

const shutdown = createShutdownHandler(client);

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

client.login(env.TOKEN).catch((err) => {
  Sentry.captureException(err);
  sendErrorLog(err, 'Login Failed');
});
