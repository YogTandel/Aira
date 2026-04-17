import {
  sendCommandLog,
  sendErrorLog,
  sendGuildJoinLog,
  sendGuildLeaveLog,
  sendShutdownLog,
  sendStartupLog,
} from '@/utils/webhookLogger';
import {
  ChannelType,
  Client,
  GatewayIntentBits,
  MessageFlags,
  PermissionsBitField,
} from 'discord.js';
import 'dotenv/config';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { connectWS } from '@/services/ws';
import { showBanner } from '@/utils/banner';
import { handlePrefix } from '@/handlers/prefixHandler';
import { loadCommands } from '@/handlers/commandHandler';
import { handleMention } from '@/handlers/mentionHandler';
import { buildStatsUI } from '@/commands/stats/ui/buildStatsUI';
import { buildDMUI, buildOnboardingUI } from '@/ui/buildOnboardingUI';

/**
 * Global error handlers
 */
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
(client as any).commands = commands;
logger.info(`📦 Loaded ${commands.size} commands`);

let isShuttingDown = false;

/**
 * Ready event
 */
client.once('clientReady', (client) => {
  showBanner();

  logger.info(`🌐 Serving ${client.guilds.cache.size} servers`);
  logger.log('success', `🤖 Logged in as ${client.user.tag}`);

  connectWS(client);

  sendStartupLog(client);
});

/**
 * Client-level error
 */
client.on('error', (err) => {
  sendErrorLog(err, 'Client Error');
});

/**
 * Slash commands
 */
client.on('interactionCreate', async (interaction) => {
  /**
   * 🔘 BUTTON HANDLER (STATS UI)
   */
  if (interaction.isButton()) {
    const id = interaction.customId;

    let page = 'stats';

    if (id === 'dev_page') page = 'dev';
    if (id === 'stats_page') page = 'stats';
    if (id === 'system_page') page = 'system';
    if (id === 'perf_page') page = 'performance';

    try {
      await interaction.deferUpdate();

      await interaction.editReply({
        components: [await buildStatsUI(interaction.client, page)],
      });
    } catch (err) {
      logger.error('Stats button error');
      sendErrorLog(err, 'Stats Button');
    }

    return; // 🔥 VERY IMPORTANT (stop execution)
  }

  /**
   * ⚡ SLASH COMMANDS
   */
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
  handleMention(message, client);
});

/**
 *  GUILD JOIN
 */
client.on('guildCreate', async (guild) => {
  try {
    const owner = await guild.fetchOwner().catch(() => null);

    let inviter: any = null;

    /**
     *  GET INVITER (Audit Logs)
     */
    try {
      const logs = await guild.fetchAuditLogs({
        limit: 5,
        type: 28,
      });

      const entry = logs.entries.first();
      if (entry) inviter = entry.executor;
    } catch {}

    /**
     *  SEND MESSAGE IN SERVER
     */
    const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));

    const channel =
      guild.systemChannel ??
      guild.channels.cache.find((c) => {
        if (c.type !== ChannelType.GuildText) return false;
        if (!me) return false;

        const perms = c.permissionsFor(me);
        return perms?.has(PermissionsBitField.Flags.SendMessages);
      });

    if (channel && channel.isTextBased()) {
      try {
        await channel.send({
          components: buildOnboardingUI(client, guild),
          flags: MessageFlags.IsComponentsV2,
        });
      } catch (err: any) {
        logger.error('Onboarding send failed:', err?.rawError || err);
        await sendErrorLog(err, 'Onboarding Message Send Failed', client);
      }
    }

    /**
     *  DM OWNER
     */
    if (owner) {
      await owner
        .send({
          components: buildDMUI(client, guild),
          flags: MessageFlags.IsComponentsV2,
        })
        .catch(() => {});
    }

    /**
     *  DM INVITER
     */
    if (inviter && inviter.id !== owner?.id) {
      await inviter
        .send({
          components: buildDMUI(client, guild),
          flags: MessageFlags.IsComponentsV2,
        })
        .catch(() => {});
    }

    /**
     *  LOG
     */
    await sendGuildJoinLog(client, guild);
  } catch (err) {
    logger.error('Guild join error: ', err);
    await sendErrorLog(err, 'Guild Join Event', client);
  }
});

/**
 *  GUILD LEAVE
 */
client.on('guildDelete', async (guild) => {
  try {
    await sendGuildLeaveLog(client, guild);
  } catch (err) {
    await sendErrorLog(err, 'Guild Leave Event', client);
  }
});

/**
 * Graceful shutdown
 */
async function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  try {
    logger.warn(`[SHUTDOWN] (${signal})`);

    await sendShutdownLog(client, signal);

    await new Promise((resolve) => setTimeout(resolve, 1000));

    await client.destroy();

    logger.info('✅ Discord client destroyed');

    process.exit(0);
  } catch (err) {
    logger.error('Shutdown error');
    await sendErrorLog(err, 'Shutdown Error');

    await new Promise((resolve) => setTimeout(resolve, 1000));
    process.exit(1);
  }
}

/**
 * Handle termination signals for graceful shutdown
 */
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

/**
 * Login with error catch
 */
client.login(env.TOKEN).catch((err) => {
  sendErrorLog(err, 'Login Failed');
});
