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
import { antinukeProtections, guildPrefixes } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { env } from '@/config/env';
import { Client, ContainerBuilder, MessageFlags, TextDisplayBuilder } from 'discord.js';
import { canUseStats } from '@/commands/stats/handler';
import { buildStatsUI } from '@/commands/stats/ui/buildStatsUI';
import { handleAntinukeButtons } from '@/handlers/antinuke/buttons';
import { sendCommandLog, sendErrorLog } from '@/utils/webhookLogger';
import { handleWhitelistInteractions } from '@/handlers/whitelist/buttons';
import { handleWhitelistManage } from '@/handlers/whitelist/whitelistHandler';
import { handleButton as handleHideButton } from '@/commands/moderation/hide';
import buildAntinukeCategoryUI from '@/commands/security/antinuke/ui/CategoryUI';
import { handleButton as handleUnhideButton } from '@/commands/moderation/unhide';
import { handleAntinukeCategory } from '@/commands/security/antinuke/utils/handleAntinukeCategory';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { buildHelpContainer } from '@/commands/help/ui/ui';
import { buildCategoryCommandListUI } from '@/commands/help/utils/helpCategoryHandler';
import { getBotProfile } from '@/utils/getBotProfile';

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

  if (id === 'help_category') {
    if (!interaction.guild) return true;

    const selected = interaction.values[0];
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

  if (!id.startsWith('antinuke_limit_modal_')) return false;
  if (!interaction.guild) return true;

  const key = id.split('_').slice(3).join('_');
  const value = interaction.fields.getTextInputValue('limit_input');
  const parsed = parseInt(value);

  if (isNaN(parsed) || parsed < 0 || parsed > 5) {
    await interaction.reply({
      content: `${icons.cross} Limit must be between 0 and 5`,
      flags: MessageFlags.Ephemeral,
    });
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

  await interaction.followUp({
    content: `${icons.tick} Limit updated → ${parsed}`,
    flags: MessageFlags.Ephemeral,
  });

  return true;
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
    logger.error(`Slash error: ${interaction.commandName}`);

    Sentry.setContext('slash', {
      command: interaction.commandName,
      userId: interaction.user?.id,
      guildId: interaction.guild?.id,
    });

    Sentry.captureException(err);
    sendErrorLog(err, `Slash: ${interaction.commandName}`);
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

      if (interaction.isStringSelectMenu() && (await handleSelectMenuInteraction(interaction))) {
        return;
      }

      if (interaction.isModalSubmit() && (await handleModalSubmit(interaction))) return;

      if (!interaction.isChatInputCommand()) return;
      await handleChatInputCommand(interaction, commands, client);
    } catch (err) {
      logger.error('Interaction global error:', err);
      Sentry.setContext('interaction', {
        userId: interaction.user?.id,
        guildId: interaction.guild?.id,
      });

      Sentry.captureException(err);
    }
  };
}
