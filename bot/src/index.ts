import 'dotenv/config';
import { Client, GatewayDispatchEvents, GatewayIntentBits } from 'discord.js';

import { env } from '@/config/env';
import { initDb } from '@/db';
import { isManagerBot, isWorkerBot } from '@/config/botRole';
import { logger } from '@/utils/logger';
import { registerEvents } from '@/events';
import { initSentry, Sentry } from '@/lib/sentry';
import { sendErrorLog } from '@/utils/webhookLogger';
import { handleReady } from '@/handlers/readyHandler';
import { handlePrefix } from '@/handlers/prefixHandler';
import { handleMusicPanelMessage } from '@/music/handlers/panelMessage';
import { handleScamMessage } from '@/security/scamShield/handleMessage';
import { handleHoneypotMessage } from '@/security/honeypot/handleMessage';
import { handlePunishPubMessage } from '@/security/punishPub/handleMessage';
import { loadCommands } from '@/handlers/commandHandler';
import { createShutdownHandler } from '@/utils/shutdown';
import { handleSocialEmbedMessage } from '@/social/embed/handler';
import { handleMention } from '@/handlers/mentionHandler';
import { handleAfkMessage } from '@/handlers/afkHandler';
import { cacheSentMessage } from '@/utils/snipeCache';
import { createInteractionHandler } from '@/handlers/interactionHandler';
import { handleGuildCreate, handleGuildDelete } from '@/handlers/guildLifecycleHandler';
import { setupRiffy } from '@/music/riffyClient';
import { registerMusicEvents } from '@/music/events';
import { registerMusicVoiceMonitor } from '@/music/voiceMonitor';
import { initMusicard } from '@/music/musicardRender';
import { getMusicSettings, isMusicPanelChannel } from '@/music/db/musicDb';
import { buildMusicQueryFromMessage } from '@/music/resolve';
import { stopWorkerFleetListener } from '@/music/fleet/workerListener';
import { stopManagerFleetListener } from '@/music/fleet/managerListener';
import { rejectAllFleetResults } from '@/music/fleet/publish';
import { shutdownLiveLyrics } from '@/music/lyrics/liveLyrics';
import { stopSocialNotifyPoller } from '@/social/notify/poller';
import {
  startBotWebhookServer,
  stopBotWebhookServer,
} from '@/social/notify/webhook/server';
import {
  handleWorkerFleetGuildJoin,
  handleWorkerFleetGuildLeave,
} from '@/music/fleet/guildLog';
import * as workerInfo from '@/commands/worker/info';

initSentry();

process.on('unhandledRejection', (err) => {
  sendErrorLog(err, 'Unhandled Rejection');
  Sentry.captureException(err);
});

process.on('uncaughtException', (err) => {
  sendErrorLog(err, 'Uncaught Exception');
  Sentry.captureException(err);
});

const workerIntents = [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates];

const managerIntents = [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.GuildVoiceStates,
  GatewayIntentBits.GuildMembers,
  GatewayIntentBits.GuildModeration,
  GatewayIntentBits.MessageContent,
  GatewayIntentBits.GuildMessageReactions,
  GatewayIntentBits.AutoModerationConfiguration,
  GatewayIntentBits.AutoModerationExecution,
];

const client = new Client({
  intents: isWorkerBot() ? workerIntents : managerIntents,
});

initMusicard();
setupRiffy(client);
registerMusicEvents(client);
registerMusicVoiceMonitor(client);

let commands: Map<string, any> | null = null;

if (isManagerBot()) {
  commands = loadCommands();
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

  client.on('interactionCreate', createInteractionHandler(commands, client));

  client.on('messageCreate', async (message) => {
    if (await handleHoneypotMessage(message)) return;
    if (await handleScamMessage(message)) return;
    if (await handlePunishPubMessage(message)) return;
    if (await handleMusicPanelMessage(message, client)) return;
    if (await handleSocialEmbedMessage(message)) return;
    handlePrefix(message, commands!, client);
    handleMention(message, client);
    handleAfkMessage(message);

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

  // Spotify/YouTube embeds often arrive after messageCreate with empty embeds —
  // retry panel consume when the embed appears (Soundy-style paste-to-play).
  client.on('messageUpdate', async (oldMessage: any, newMessage: any) => {
    try {
      if (!newMessage?.guild || newMessage.author?.bot) return;
      const settings = await getMusicSettings(newMessage.guild.id);
      if (!isMusicPanelChannel(settings, newMessage.channel?.id)) return;

      const hadQuery = Boolean(buildMusicQueryFromMessage(oldMessage));
      const hasQuery = Boolean(buildMusicQueryFromMessage(newMessage));
      if (!hasQuery || hadQuery) return;

      await handleMusicPanelMessage(newMessage, client);
    } catch {
      // ignore
    }
  });

  client.on('guildCreate', (guild) => handleGuildCreate(client, guild));
  client.on('guildDelete', (guild) => handleGuildDelete(client, guild));
} else {
  logger.info(`🎵 Worker ${env.WORKER_ID} — music-only mode`);

  client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName !== workerInfo.data.name) return;
    try {
      await workerInfo.execute(interaction);
    } catch (err) {
      logger.error('[Worker] /info error:', err);
    }
  });

  client.on('guildCreate', (guild) => void handleWorkerFleetGuildJoin(client, guild));
  client.on('guildDelete', (guild) => void handleWorkerFleetGuildLeave(client, guild));
}

client.once('clientReady', handleReady);

client.on('error', (err) => {
  sendErrorLog(err, 'Client Error');
  Sentry.captureException(err);
});

client.on('raw', (packet) => {
  if (
    ![GatewayDispatchEvents.VoiceStateUpdate, GatewayDispatchEvents.VoiceServerUpdate].includes(
      packet.t as GatewayDispatchEvents,
    )
  ) {
    return;
  }

  // Discord can send VOICE_SERVER_UPDATE with a null endpoint during disconnect /
  // region change races. Riffy's setServerUpdate throws on that — swallow it so it
  // doesn't become an unhandledRejection (Sentry AIRA-BOT-19).
  void Promise.resolve((client as any).riffy?.updateVoiceState(packet)).catch((err: unknown) => {
    const message = String((err as Error)?.message ?? err ?? '');
    if (message.includes("Missing 'endpoint' property")) {
      logger.debug(`[Music] Ignoring VOICE_SERVER_UPDATE without endpoint: ${message}`);
      return;
    }
    logger.warn(`[Music] updateVoiceState failed: ${message}`);
  });
});

const baseShutdown = createShutdownHandler(client);

async function shutdown(signal: string) {
  rejectAllFleetResults();
  shutdownLiveLyrics();
  stopSocialNotifyPoller();
  stopBotWebhookServer();
  await stopWorkerFleetListener().catch(() => null);
  await stopManagerFleetListener().catch(() => null);
  await baseShutdown(signal);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

async function start() {
  await initDb();
  if (isManagerBot()) {
    startBotWebhookServer(client);
  }
  await client.login(env.TOKEN);
}

start().catch((err) => {
  Sentry.captureException(err);
  sendErrorLog(err, 'Startup Failed');
});
