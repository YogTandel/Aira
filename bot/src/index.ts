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
import {
  handleAutomodPunishmentSelect,
  handleAutomodPunishmentRefresh,
  handleAutomodExcludeRoles,
  handleAutomodExcludeChannels,
} from '@/commands/automod/commands/punishment';
import 'dotenv/config';
import { db } from '@/db';
import { env } from '@/config/env';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { connectWS } from '@/services/ws';
import { registerEvents } from '@/events';
import { showBanner } from '@/utils/banner';
import { initSentry, Sentry } from '@/lib/sentry';
import { antinukeProtections } from '@/db/schema';
import { handlePrefix } from '@/handlers/prefixHandler';
import { loadCommands } from '@/handlers/commandHandler';
import { handleMention } from '@/handlers/mentionHandler';
import { buildStatsUI } from '@/commands/stats/ui/buildStatsUI';
import { handleAntinukeButtons } from '@/handlers/antinuke/buttons';
import { buildDMUI, buildOnboardingUI } from '@/ui/buildOnboardingUI';
import { handleWhitelistInteractions } from '@/handlers/whitelist/buttons';
import { handleWhitelistManage } from '@/handlers/whitelist/whitelistHandler';
import buildAntinukeCategoryUI from '@/commands/security/antinuke/ui/CategoryUI';
import { handleAntinukeCategory } from '@/commands/security/antinuke/utils/handleAntinukeCategory';
import { handleButton as handleHideButton } from '@/commands/moderation/hide';
import { handleButton as handleUnhideButton } from '@/commands/moderation/unhide';

initSentry();

/**
 * Global error handlers
 */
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
    if (opt.type === 1) {
      totalSubcommands++;
    }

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

let isShuttingDown = false;

/**
 * Ready event
 */
client.once('clientReady', (client) => {
  showBanner();

  logger.info(`🌐 Serving ${client.guilds.cache.size} servers`);
  logger.success(`🤖 Logged in as ${client.user.tag}`);

  connectWS(client);

  sendStartupLog(client);
});

/**
 *  REGISTER ANTINUKE EVENTS HERE
 */
registerEvents(client);

/**
 * Client-level error
 */
client.on('error', (err) => {
  sendErrorLog(err, 'Client Error');
  Sentry.captureException(err);
});

/**
 * Slash commands
 */
client.on('interactionCreate', async (interaction) => {
  try {
    /**
     * BUTTONS
     */
    if (interaction.isButton()) {
      const id = interaction.customId;

      /**
       * STATS BUTTONS
       */
      if (id === 'dev_page' || id === 'stats_page' || id === 'system_page' || id === 'perf_page') {
        let page = 'stats';

        if (id === 'dev_page') page = 'dev';
        if (id === 'system_page') page = 'system';
        if (id === 'perf_page') page = 'performance';

        await interaction.deferUpdate();

        return interaction.editReply({
          components: [await buildStatsUI(interaction.client, page)],
        });
      }

      /**
       * ANTINUKE BUTTONS
       */
      const handledAntinuke = await handleAntinukeButtons(interaction);
      if (handledAntinuke) return;

      /**
       * AUTOMOD PUNISHMENT REFRESH BUTTON
       */
      const handledAutomodRefresh = await handleAutomodPunishmentRefresh(interaction);
      if (handledAutomodRefresh) return;

      /**
       * HIDE BUTTONS
       */
      if (id.startsWith('hide_toggle:') || id === 'delete_message') {
        await handleHideButton(interaction);
        return;
      }

      /**
       * UNHIDE BUTTONS
       */
      if (id.startsWith('unhide_toggle:') || id === 'unhide_delete_message') {
        await handleUnhideButton(interaction);
        return;
      }
    }

    /**
     * WHITELIST VIEW / REMOVE
     */
    if (interaction.isStringSelectMenu() || interaction.isButton()) {
      await handleWhitelistInteractions(interaction);
    }

    /**
     * WHITELIST MANAGE
     */
    if (interaction.isStringSelectMenu() || interaction.isButton()) {
      await handleWhitelistManage(interaction);
    }

    /**
     * ANTINUKE DROPDOWNS
     */
    if (interaction.isStringSelectMenu()) {
      const id = interaction.customId;

      if (id === 'antinuke_category') {
        const selected = interaction.values[0];
        return handleAntinukeCategory(interaction, selected);
      }

      if (id.startsWith('automod_punishment_')) {
        const handled = await handleAutomodPunishmentSelect(interaction);
        if (handled) return;
      }

      if (id === 'automod_exclude_roles') {
        const handled = await handleAutomodExcludeRoles(interaction);
        if (handled) return;
      }

      if (id === 'automod_exclude_channels') {
        const handled = await handleAutomodExcludeChannels(interaction);
        if (handled) return;
      }

      if (id.startsWith('antinuke_punishment_')) {
        if (!interaction.guild) return;

        const key = id.split('_').slice(2).join('_');
        const raw = interaction.values[0];

        if (!['ban', 'kick', 'timeout'].includes(raw)) return;

        const value = raw as 'ban' | 'kick' | 'timeout';

        await db
          .insert(antinukeProtections)
          .values({
            guildId: interaction.guild.id,
            key,
            punishment: value,
          })
          .onConflictDoUpdate({
            target: [antinukeProtections.guildId, antinukeProtections.key],
            set: {
              punishment: value,
              updatedAt: new Date(),
            },
          });

        const ui = await buildAntinukeCategoryUI(
          interaction.client,
          interaction.user,
          interaction.guild.id,
          key,
        );

        await interaction.deferUpdate();
        return interaction.editReply(ui);
      }
    }

    /**
     * MODALS
     */
    if (interaction.isModalSubmit()) {
      const id = interaction.customId;

      if (id.startsWith('antinuke_limit_modal_')) {
        if (!interaction.guild) return;

        const key = id.split('_').slice(3).join('_');
        const value = interaction.fields.getTextInputValue('limit_input');
        const parsed = parseInt(value);

        if (isNaN(parsed) || parsed < 0 || parsed > 5) {
          return interaction.reply({
            content: `${icons.cross} Limit must be between 0 and 5`,
            flags: MessageFlags.Ephemeral,
          });
        }

        await db
          .insert(antinukeProtections)
          .values({
            guildId: interaction.guild.id,
            key,
            limit: parsed,
          })
          .onConflictDoUpdate({
            target: [antinukeProtections.guildId, antinukeProtections.key],
            set: {
              limit: parsed,
              updatedAt: new Date(),
            },
          });

        const ui = await buildAntinukeCategoryUI(
          interaction.client,
          interaction.user,
          interaction.guild.id,
          key,
        );

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        if (interaction.message) {
          await interaction.message.edit(ui);
        }

        return interaction.followUp({
          content: `${icons.tick} Limit updated → ${parsed}`,
          flags: MessageFlags.Ephemeral,
        });
      }
    }

    if (!interaction.isChatInputCommand()) return;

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

      Sentry.setContext('slash', {
        command: interaction.commandName,
        userId: interaction.user?.id,
        guildId: interaction.guild?.id,
      });

      Sentry.captureException(err);

      sendErrorLog(err, `Slash: ${interaction.commandName}`);
    }
  } catch (err) {
    logger.error('Interaction global error:', err);
    Sentry.setContext('interaction', {
      userId: interaction.user?.id,
      guildId: interaction.guild?.id,
    });

    Sentry.captureException(err);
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
    Sentry.setContext('guild_join', {
      guildId: guild.id,
    });

    Sentry.captureException(err);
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
    Sentry.captureException(err);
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
  Sentry.captureException(err);
  sendErrorLog(err, 'Login Failed');
});
