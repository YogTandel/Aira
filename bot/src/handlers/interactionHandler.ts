import {
  handleAutomodExcludeChannels,
  handleAutomodExcludeRoles,
  handleAutomodPunishmentRefresh,
  handleAutomodPunishmentSelect,
} from '@/commands/automod/commands/punishment';
import { db } from '@/db';
import { icons } from '@/utils/icons';
import { Sentry } from '@/lib/sentry';
import { logger } from '@/utils/logger';
import { getBotProfile } from '@/utils/getBotProfile';
import { canUseStats } from '@/commands/stats/handler';
import { getGuildPrefix, invalidateGuildPrefixCache } from '@/utils/getGuildPrefix';
import { buildHelpContainer } from '@/commands/help/ui/ui';
import { buildStatsUI } from '@/commands/stats/ui/buildStatsUI';
import { antinukeProtections, guildPrefixes } from '@/db/schema';
import { handleAntinukeButtons } from '@/handlers/antinuke/buttons';
import { sendCommandLog, sendErrorLog } from '@/utils/webhookLogger';
import { isUnknownInteractionError } from '@/music/slashRespond';
import { handleWhitelistInteractions } from '@/handlers/whitelist/buttons';
import { handleWhitelistManage } from '@/handlers/whitelist/whitelistHandler';
import { handleButton as handleHideButton } from '@/commands/moderation/hide';
import buildAntinukeCategoryUI from '@/commands/security/antinuke/ui/CategoryUI';
import { handleButton as handleUnhideButton } from '@/commands/moderation/unhide';
import { handleScopeConfirm } from '@/commands/utility/afk/index';
import { handleProfileMediaButton } from '@/commands/utility/shared/handleProfileMediaButton';
import { handleMusicButton } from '@/music/handlers/buttons';
import { handleMusicSelect } from '@/music/handlers/selects';
import {
  handleFleetMusicButton,
  handleFleetMusicSelect,
} from '@/music/handlers/fleetButtons';
import { handleTempVoiceButton } from '@/tempvoice/handlers/buttons';
import { handleTempVoiceSelect } from '@/tempvoice/handlers/selects';
import { handleTempVoiceModal } from '@/tempvoice/handlers/modals';
import { handleF1PredictionModal } from '@/commands/f1/handlers/modals';
import { handleF1Button } from '@/commands/f1/handlers/buttons';
import {
  handleTicketButton,
  handleTicketSelect,
} from '@/commands/ticket/handlers/interactions';
import { handleTicketModal } from '@/commands/ticket/handlers/modals';
import { handleTicketControlButton } from '@/ticket/handlers/ticketControls';
import {
  handleGreetingButton,
  handleGreetingChannelSelect,
  handleGreetingModal,
} from '@/greeting/handlers/interactions';
import {
  handleLoggerButton,
  handleLoggerChannelSelect,
  handleLoggerStringSelect,
} from '@/logger/handlers/interactions';
import { buildCategoryCommandListUI } from '@/commands/help/utils/helpCategoryHandler';
import { handleSocialNotifyButton } from '@/handlers/socialNotifyButtons';
import {
  handleScamChannelSelect,
  handleScamStringSelect,
} from '@/commands/security/scam/handlers/selects';
import {
  handleHoneypotChannelSelect,
  handleHoneypotStringSelect,
} from '@/commands/security/honeypot/handlers/selects';
import { handleHoneypotButton } from '@/commands/security/honeypot/handlers/buttons';
import { handleCurfewButton } from '@/commands/security/curfew/handlers/buttons';
import { handleCurfewTimeModal } from '@/commands/security/curfew/handlers/modals';
import { handleScheduleButton } from '@/commands/utility/schedule/handlers/buttons';
import { handleScheduleCreateModal } from '@/commands/utility/schedule/handlers/modals';
import {
  handleScheduleMenuSelect,
  handleScheduleDeleteSelect,
} from '@/commands/utility/schedule/handlers/selects';
import { handleSpotifySelect } from '@/handlers/spotifySelect';
import { handleJailButton } from '@/commands/security/jail/handlers/buttons';
import {
  handleCustomizeStatusButton,
  handleCustomizeStatusModal,
  handleCustomizeStatusSelect,
} from '@/commands/customize/handlers/statusInteractions';
import {
  handleCustomizeActivityButton,
  handleCustomizeActivityModal,
  handleCustomizeActivitySelect,
} from '@/commands/customize/handlers/activityInteractions';
import {
  handleCreateInviteButton,
  handleCreateInviteSelect,
} from '@/commands/utility/createinvite/handlers/interactions';
import {
  handleGameButton,
  handleGameModal,
  handleGameSelect,
} from '@/commands/game/handlers/interactions';
import { handleGiveawayButton } from '@/giveaway/manager';
import {
  handleRoleButtonInteraction,
  handleRoleSelectInteraction,
} from '@/roles/handlers/interactions';
import { handleRoleplayButton } from '@/commands/roleplay/handlers/buttons';
import { handleEconomyShopSelect } from '@/economy/shopInteraction';
import { handleProfileBirthdayModal } from '@/profile/handlers/modals';
import { Client, ContainerBuilder, MessageFlags, TextDisplayBuilder } from 'discord.js';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { handleAntinukeCategory } from '@/commands/security/antinuke/utils/handleAntinukeCategory';

async function handleStatsButton(interaction: any) {
  const id = interaction.customId;

  if (id !== 'dev_page' && id !== 'stats_page' && id !== 'system_page' && id !== 'perf_page') {
    return false;
  }

  if (!canUseStats(interaction.user.id)) {
    await interaction.reply({
      components: [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.cross} Developer Only**`,
              ``,
              `> Only bot developers can use this menu.`,
            ].join('\n'),
          ),
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  let page = 'stats';

  if (id === 'dev_page') page = 'dev';
  if (id === 'system_page') page = 'system';
  if (id === 'perf_page') page = 'performance';

  await interaction.deferUpdate();
  await interaction.editReply({
    components: [await buildStatsUI(interaction.client, page)],
  });

  return true;
}

async function handleButtonInteraction(interaction: any) {
  const id = interaction.customId;

  if (await handleJailButton(interaction)) return true;

  if (await handleHoneypotButton(interaction)) return true;

  if (await handleCurfewButton(interaction)) return true;

  if (await handleScheduleButton(interaction)) return true;

  if (await handleFleetMusicButton(interaction)) return true;

  if (await handleMusicButton(interaction)) return true;

  if (await handleTempVoiceButton(interaction)) return true;

  if (await handleF1Button(interaction)) return true;

  if (await handleTicketControlButton(interaction)) return true;

  if (await handleTicketButton(interaction)) return true;

  if (await handleLoggerButton(interaction)) return true;

  if (await handleSocialNotifyButton(interaction)) return true;

  if (await handleCustomizeStatusButton(interaction)) return true;

  if (await handleCustomizeActivityButton(interaction)) return true;

  if (await handleCreateInviteButton(interaction)) return true;

  if (await handleGameButton(interaction)) return true;

  if (await handleGiveawayButton(interaction)) return true;

  if (await handleRoleButtonInteraction(interaction)) return true;

  if (await handleRoleplayButton(interaction)) return true;

  if (await handleGreetingButton(interaction)) return true;

  // ── Help buttons ────────────────────────────────────────────────────────
  if (id === 'help_close') {
    try {
      await interaction.message.delete();
    } catch {
      // Message might already be deleted
    }
    return true;
  }

  if (id === 'help_search_command' || id === 'help_search_module') {
    await interaction.reply({
      components: [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.info} **Search**\n\n> This feature is coming soon. Use the dropdown to browse categories.`,
          ),
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  if (await handleStatsButton(interaction)) return true;

  const handledAntinuke = await handleAntinukeButtons(interaction);
  if (handledAntinuke) return true;

  const handledAutomodRefresh = await handleAutomodPunishmentRefresh(interaction);
  if (handledAutomodRefresh) return true;

  if (id.startsWith('hide_toggle:') || id === 'delete_message') {
    await handleHideButton(interaction);
    return true;
  }

  if (id.startsWith('unhide_toggle:') || id === 'unhide_delete_message') {
    await handleUnhideButton(interaction);
    return true;
  }

  // ── AFK scope buttons ────────────────────────────────────────────────────
  if (id === 'afk_close') {
    await interaction.deferUpdate();
    try {
      await interaction.message.delete();
    } catch {
      // Message might already be deleted
    }
    return true;
  }

  if (id === 'afk_scope_server' || id === 'afk_scope_global') {
    const scope = id === 'afk_scope_server' ? 'server' : 'global';

    await handleScopeConfirm(interaction, scope);
    return true;
  }

  if (id.startsWith('profile_media:')) {
    await handleProfileMediaButton(interaction);
    return true;
  }

  return false;
}

async function handleSelectMenuInteraction(interaction: any) {
  const id = interaction.customId;

  if (id === 'change-prefix') {
    if (!interaction.guild) return true;

    const selected = interaction.values[0];

    try {
      await db
        .insert(guildPrefixes)
        .values({
          guildId: interaction.guild.id,
          prefix: selected,
          updatedAt: new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: guildPrefixes.guildId,
          set: { prefix: selected, updatedAt: new Date().toISOString() },
        });

      await invalidateGuildPrefixCache(interaction.guild.id);

      await interaction.reply({
        components: [
          new ContainerBuilder().addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [
                `${icons.tick} **Prefix Updated**`,
                ``,
                `> Prefix changed to \`${selected}\``,
                `> Use \`${selected}help\` to see all commands.`,
              ].join('\n'),
            ),
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    } catch (err) {
      logger.error(`[Onboarding Prefix] ${(err as Error).message}`);
      await interaction.reply({
        components: [
          new ContainerBuilder().addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `${icons.cross} Failed to update prefix. Please try again.`,
            ),
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    return true;
  }

  if (id === 'help_category' || id === 'help_category_b') {
    if (!interaction.guild) return true;

    // Normalize the selected value to match CATEGORY_COMMANDS keys
    const raw = interaction.values[0];
    const normalizeMap: Record<string, string> = {
      home: 'home',
      Customize: 'customize',
      'No Prefix': 'np',
      Others: 'others',
      'Temp Voice': 'temp_voice',
      'Custom Roles': 'custom_roles',
      Voice: 'voice',
      Greeting: 'greeting',
      Fun: 'fun',
      Games: 'games',
      YouTube: 'youtube',
      Twitch: 'twitch',
      Kick: 'kick',
      X: 'x',
      Instagram: 'instagram',
      Social: 'social',
      Rank: 'rank',
      Minecraft: 'minecraft',
      Valorant: 'valorant',
      F1: 'f1',
    };
    const selected = normalizeMap[raw] ?? raw.toLowerCase();

    const commands = interaction.client.commands;
    const profile = await getBotProfile(interaction.guildId);
    const prefix = await getGuildPrefix(interaction.guildId);

    // Home — show main help page
    if (selected === 'home') {
      // Compute stats inline
      const totalCommands = commands?.size || 0;
      let totalSubcommands = 0;
      if (commands) {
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
      }
      const stats = {
        totalCommands,
        totalSubcommands,
        totalAll: totalCommands + totalSubcommands,
      };

      await interaction.update({
        components: buildHelpContainer(interaction.client, stats, prefix, profile),
        flags: MessageFlags.IsComponentsV2,
      });
      return true;
    }

    await interaction.update({
      components: buildCategoryCommandListUI(
        interaction.client,
        commands,
        selected,
        prefix,
        profile,
      ),
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  if (id === 'antinuke_category') {
    const selected = interaction.values[0];
    await handleAntinukeCategory(interaction, selected);
    return true;
  }

  if (id.startsWith('automod_punishment_')) {
    return handleAutomodPunishmentSelect(interaction);
  }

  if (id === 'automod_exclude_roles') {
    return handleAutomodExcludeRoles(interaction);
  }

  if (id === 'automod_exclude_channels') {
    return handleAutomodExcludeChannels(interaction);
  }

  if (await handleLoggerStringSelect(interaction)) return true;

  if (id.startsWith('antinuke_punishment_')) {
    if (!interaction.guild) return true;

    const key = id.split('_').slice(2).join('_');
    const raw = interaction.values[0];

    if (!['ban', 'kick', 'timeout'].includes(raw)) return true;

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
          updatedAt: new Date().toISOString(),
        },
      });

    const ui = await buildAntinukeCategoryUI(
      interaction.client,
      interaction.user,
      interaction.guild.id,
      key,
    );

    await interaction.deferUpdate();
    await interaction.editReply(ui);
    return true;
  }

  return false;
}

async function handleModalSubmit(interaction: any) {
  const id = interaction.customId;

  if (await handleTempVoiceModal(interaction)) return true;

  if (await handleF1PredictionModal(interaction)) return true;

  if (await handleTicketModal(interaction)) return true;

  if (await handleCustomizeStatusModal(interaction)) return true;

  if (await handleCustomizeActivityModal(interaction)) return true;

  if (await handleGameModal(interaction)) return true;

  if (await handleGreetingModal(interaction)) return true;

  if (await handleProfileBirthdayModal(interaction)) return true;

  if (await handleCurfewTimeModal(interaction)) return true;

  if (await handleScheduleCreateModal(interaction)) return true;

  if (!id.startsWith('antinuke_limit_modal_')) return false;
  if (!interaction.guild) return true;

  const key = id.split('_').slice(3).join('_');
  const value = interaction.fields.getTextInputValue('limit_input');
  const parsed = parseInt(value);

  if (isNaN(parsed) || parsed < 0 || parsed > 5) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Limit must be between 0 and 5`, true),
    );
    return true;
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
        updatedAt: new Date().toISOString(),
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

  await interaction.followUp(
    buildSimpleReply(`${icons.tick} Limit updated → ${parsed}`, true),
  );

  return true;
}

/** Discord API error codes that mean "I don't have the permissions to do that". */
const MISSING_PERMISSION_CODES = new Set([50013, 50001]);

function getDiscordApiErrorCode(err: unknown): number | undefined {
  const e = err as Record<string, any> | null | undefined;
  return e?.code ?? e?.rawError?.code;
}

/** Best-effort ephemeral reply so users see *something* instead of a silently failed command. */
async function replyWithCommandError(interaction: any, err: unknown) {
  const code = getDiscordApiErrorCode(err);
  const isMissingPermission = MISSING_PERMISSION_CODES.has(code as number);

  const content = isMissingPermission
    ? `${icons.cross} I'm missing permissions to do that. Please check my role's permissions (and role position, for role-related actions) and try again.`
    : `${icons.cross} Something went wrong running that command. Please try again.`;

  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(buildSimpleReply(content, true));
    } else {
      await interaction.reply(buildSimpleReply(content, true));
    }
  } catch {
    // interaction expired or already handled — nothing more we can do
  }
}

async function handleChatInputCommand(interaction: any, commands: any, client: Client) {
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
    if (isUnknownInteractionError(err)) {
      logger.warn(`Slash interaction expired: ${interaction.commandName}`);
      return;
    }

    logger.error(`Slash error: ${interaction.commandName}`, err);

    Sentry.setContext('slash', {
      command: interaction.commandName,
      userId: interaction.user?.id,
      guildId: interaction.guild?.id,
    });

    Sentry.captureException(err);
    sendErrorLog(err, `Slash: ${interaction.commandName}`);
    await replyWithCommandError(interaction, err);
  }
}

async function handleContextMenuCommand(interaction: any, commands: any, client: Client) {
  const command = commands.get(interaction.commandName);
  if (!command) return;

  const run = command.executeContextMenu || command.execute;
  if (!run) return;

  try {
    await run(interaction);
    logger.info(`Context menu: ${interaction.commandName}`);
    await sendCommandLog({
      command: interaction.commandName,
      user: interaction.user,
      guild: interaction.guild ?? { name: 'DM', id: 'N/A' },
      channel: interaction.channel ?? { name: 'DM', id: 'N/A' },
      client,
    });
  } catch (err) {
    if (isUnknownInteractionError(err)) {
      logger.warn(`Context menu interaction expired: ${interaction.commandName}`);
      return;
    }
    logger.error(`Context menu error: ${interaction.commandName}`, err);
    Sentry.captureException(err);
    sendErrorLog(err, `Context menu: ${interaction.commandName}`);
    await replyWithCommandError(interaction, err);
  }
}

export function createInteractionHandler(commands: any, client: Client) {
  return async function handleInteractionCreate(interaction: any) {
    try {
      if (interaction.isButton() && (await handleButtonInteraction(interaction))) return;

      if (interaction.isStringSelectMenu() || interaction.isButton()) {
        await handleWhitelistInteractions(interaction);
      }

      if (interaction.isStringSelectMenu() || interaction.isButton()) {
        await handleWhitelistManage(interaction);
      }

      if (interaction.isStringSelectMenu() && (await handleFleetMusicSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleMusicSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleSpotifySelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleCustomizeStatusSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleCustomizeActivitySelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleCreateInviteSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleGameSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleRoleSelectInteraction(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleEconomyShopSelect(interaction))) {
        return;
      }

      if (
        (interaction.isStringSelectMenu() || interaction.isUserSelectMenu()) &&
        (await handleTempVoiceSelect(interaction))
      ) {
        return;
      }

      if (interaction.isChannelSelectMenu() && (await handleTicketSelect(interaction))) {
        return;
      }

      if (interaction.isRoleSelectMenu() && (await handleTicketSelect(interaction))) {
        return;
      }

      if (interaction.isChannelSelectMenu() && (await handleLoggerChannelSelect(interaction))) {
        return;
      }

      if (interaction.isChannelSelectMenu() && (await handleGreetingChannelSelect(interaction))) {
        return;
      }

      if (interaction.isChannelSelectMenu() && (await handleScamChannelSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleScamStringSelect(interaction))) {
        return;
      }

      if (interaction.isChannelSelectMenu() && (await handleHoneypotChannelSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleHoneypotStringSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleScheduleMenuSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleScheduleDeleteSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleTicketSelect(interaction))) {
        return;
      }

      if (interaction.isStringSelectMenu() && (await handleSelectMenuInteraction(interaction))) {
        return;
      }

      if (interaction.isModalSubmit() && (await handleModalSubmit(interaction))) return;

      if (interaction.isAutocomplete()) {
        const command = commands.get(interaction.commandName);
        try {
          if (command?.autocomplete) {
            await command.autocomplete(interaction);
          } else if (!interaction.responded) {
            await interaction.respond([]);
          }
        } catch (err) {
          if (!isUnknownInteractionError(err)) {
            logger.warn(
              `Autocomplete ${interaction.commandName}: ${(err as Error)?.message ?? err}`,
            );
          }
          try {
            if (!interaction.responded) await interaction.respond([]);
          } catch {
            // expired
          }
        }
        return;
      }

      if (interaction.isMessageContextMenuCommand() || interaction.isUserContextMenuCommand()) {
        await handleContextMenuCommand(interaction, commands, client);
        return;
      }

      if (!interaction.isChatInputCommand()) return;
      await handleChatInputCommand(interaction, commands, client);
    } catch (err) {
      if (isUnknownInteractionError(err)) {
        logger.warn('Interaction expired before handler finished');
        return;
      }
      logger.error('Interaction global error:', err);
      Sentry.setContext('interaction', {
        userId: interaction.user?.id,
        guildId: interaction.guild?.id,
      });

      Sentry.captureException(err);
      await replyWithCommandError(interaction, err);
    }
  };
}
