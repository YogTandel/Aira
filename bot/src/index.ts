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
  EmbedBuilder,
  GatewayIntentBits,
  MessageFlags,
  PermissionsBitField,
} from 'discord.js';
import 'dotenv/config';
import { db } from '@/db';
import { env } from '@/config/env';
import { and, eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { connectWS } from '@/services/ws';
import { showBanner } from '@/utils/banner';
import { handlePrefix } from '@/handlers/prefixHandler';
import { loadCommands } from '@/handlers/commandHandler';
import { handleMention } from '@/handlers/mentionHandler';
import { antinuke, antinukeProtections, extraOwners, whitelist } from '@/db/schema';
import { buildStatsUI } from '@/commands/stats/ui/buildStatsUI';
import { buildDMUI, buildOnboardingUI } from '@/ui/buildOnboardingUI';
import { buildAntinukeFixUI } from '@/commands/security/antinuke/ui/FixUI';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';
import { buildAntinukeSetupUI } from '@/commands/security/antinuke/ui/SetupUI';
import buildAntinukeCategoryUI from '@/commands/security/antinuke/ui/CategoryUI';
import { buildLimitModal } from '@/commands/security/antinuke/utils/buildLimitModal';
import { handleAntinukeCategory } from '@/commands/security/antinuke/utils/handleAntinukeCategory';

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
   * =========================
   * BUTTON HANDLER
   * =========================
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

      try {
        await interaction.deferUpdate();

        await interaction.editReply({
          components: [await buildStatsUI(interaction.client, page)],
        });
      } catch (err) {
        logger.error('Stats button error');
        sendErrorLog(err, 'Stats Button');
      }

      return;
    }

    /**
     * ANTINUKE BUTTONS
     */
    if (id.startsWith('antinuke_')) {
      try {
        /**
         * FIX DASHBOARD
         */
        if (id === 'antinuke_fix') {
          await interaction.deferUpdate();
          const ui = buildAntinukeFixUI(interaction.user);
          return interaction.editReply(ui);
        }

        /**
         * BACK
         */
        if (id === 'antinuke_back') {
          if (!interaction.guild) return;

          await interaction.deferUpdate();

          const ui = await buildAntinukeSetupUI(
            interaction.client,
            interaction.user,
            interaction.guild.id,
          );

          return interaction.editReply(ui);
        }

        /**
         * GLOBAL DISABLE
         */
        if (id === 'antinuke_disable') {
          if (!interaction.guild) return;

          await db
            .insert(antinuke)
            .values({
              guildId: interaction.guild.id,
              enabled: false,
            })
            .onConflictDoUpdate({
              target: antinuke.guildId,
              set: { enabled: false, updatedAt: new Date() },
            });

          return interaction.reply({
            content: `${icons.tick} Antinuke disabled`,
            flags: MessageFlags.Ephemeral,
          });
        }

        /**
         * SAVE SETTINGS
         */
        if (id === 'antinuke_save') {
          if (!interaction.guild) return;

          const guildId = interaction.guild.id;

          /**
           * ENABLE ANTINUKE
           */
          await db
            .insert(antinuke)
            .values({
              guildId,
              enabled: true,
            })
            .onConflictDoUpdate({
              target: antinuke.guildId,
              set: { enabled: true, updatedAt: new Date() },
            });

          /**
           * GET DATA FOR SUMMARY
           */
          const protections = await db
            .select()
            .from(antinukeProtections)
            .where(eq(antinukeProtections.guildId, guildId));

          const whitelistCount = await db
            .select()
            .from(whitelist)
            .where(eq(whitelist.guildId, guildId));

          const extraOwnersCount = await db
            .select()
            .from(extraOwners)
            .where(eq(extraOwners.guildId, guildId));

          /**
           * BUILD SUCCESS EMBED 🔥
           */
          const embed = new EmbedBuilder()
            .setTitle(`${icons.shield} Settings Saved Successfully`)
            .setDescription(
              `${icons.tick} All antinuke settings have been saved and are now active.`,
            )
            .setColor(0x1f2937)
            .addFields(
              {
                name: 'Configuration Summary',
                value:
                  `**Active Protections:** ${protections.length}/13 categories\n` +
                  `**System Status:** Enabled\n` +
                  `**Extra Owners:** ${extraOwnersCount.length} users\n` +
                  `**Total Whitelisted:** ${whitelistCount.length} entries`,
              },
              {
                name: 'Next Steps',
                value:
                  '• Your server is now protected with the configured settings\n' +
                  '• Use `whitelist <user/role>` to manage whitelist entries\n' +
                  '• Use `antinuke setup` anytime to modify settings',
              },
            )
            .setFooter({
              text: `Configured by ${interaction.user.username}`,
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setTimestamp();

          /**
           * DISABLE UI (LIKE DISCORD SETTINGS)
           */
          const disabledUI = await buildAntinukeSetupUI(
            interaction.client,
            interaction.user,
            guildId,
            true,
          );

          /**
           * UPDATE ORIGINAL MESSAGE (IMPORTANT)
           */
          await interaction.deferUpdate();

          return interaction.editReply({
            embeds: [embed],
            components: disabledUI.components,
          });
        }

        /**
         * RESET
         */
        if (id === 'antinuke_reset') {
          if (!interaction.guild) return;

          await db
            .delete(antinukeProtections)
            .where(eq(antinukeProtections.guildId, interaction.guild.id));

          return interaction.reply({
            content: `${icons.autoplay} All settings reset`,
            flags: MessageFlags.Ephemeral,
          });
        }

        if (id.startsWith('antinuke_limit_')) {
          const key = id.split('_').slice(2).join('_');

          const protection = PROTECTIONS.find((p) => p.key === key);
          if (!protection) return;

          const modal = buildLimitModal(key, protection.label);

          return interaction.showModal(modal);
        }

        if (id.startsWith('antinuke_disable_')) {
          if (!interaction.guild) return;

          const key = id.split('_').slice(2).join('_');

          /**
           * GET CURRENT STATE
           */
          const data = await db
            .select()
            .from(antinukeProtections)
            .where(
              and(
                eq(antinukeProtections.guildId, interaction.guild.id),
                eq(antinukeProtections.key, key),
              ),
            )
            .limit(1);

          const current = data[0]?.enabled ?? true;

          /**
           * TOGGLE ENABLED
           */
          await db
            .insert(antinukeProtections)
            .values({
              guildId: interaction.guild.id,
              key,
              enabled: !current,
            })
            .onConflictDoUpdate({
              target: [antinukeProtections.guildId, antinukeProtections.key],
              set: {
                enabled: !current,
                updatedAt: new Date(),
              },
            });

          /**
           * REFRESH UI
           */
          const ui = await buildAntinukeCategoryUI(
            interaction.client,
            interaction.user,
            interaction.guild.id,
            key,
          );

          await interaction.deferUpdate();
          return interaction.editReply(ui);
        }
      } catch (err) {
        logger.error('Antinuke button error', err);
      }

      return;
    }
  }

  /**
   * =========================
   * DROPDOWN HANDLER
   * =========================
   */
  if (interaction.isStringSelectMenu()) {
    const id = interaction.customId;

    /**
     * ANTINUKE CATEGORY SELECT
     * USING HANDLER (CLEAN)
     */
    if (id === 'antinuke_category') {
      const selected = interaction.values[0];

      return handleAntinukeCategory(interaction, selected);
    }

    /**
     * ANTINUKE PUNISHMENT SELECT
     */
    if (id.startsWith('antinuke_punishment_')) {
      if (!interaction.guild) return;

      const key = id.split('_').slice(2).join('_');

      const raw = interaction.values[0];
      if (!['ban', 'kick', 'timeout'].includes(raw)) return;

      const value = raw as 'ban' | 'kick' | 'timeout';

      /**
       * UPSERT
       */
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

      /**
       * REFRESH UI (VERY IMPORTANT)
       */
      const ui = await buildAntinukeCategoryUI(
        interaction.client,
        interaction.user,
        interaction.guild.id,
        key,
      );

      await interaction.deferUpdate();
      await interaction.editReply(ui);
    }

    return;
  }

  /**
   * =========================
   * MODAL HANDLER
   * =========================
   */
  if (interaction.isModalSubmit()) {
    const id = interaction.customId;

    if (id.startsWith('antinuke_limit_modal_')) {
      if (!interaction.guild) return;

      const key = id.split('_').slice(3).join('_');

      const value = interaction.fields.getTextInputValue('limit_input');
      const parsed = parseInt(value);

      /**
       * VALIDATION
       */
      if (isNaN(parsed) || parsed < 0 || parsed > 5) {
        return interaction.reply({
          content: `${icons.cross} Limit must be between 0 and 5`,
          flags: MessageFlags.Ephemeral,
        });
      }

      /**
       * SAVE
       */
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

      /**
       * REFRESH UI
       */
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

  /**
   * =========================
   * SLASH COMMANDS
   * =========================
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
