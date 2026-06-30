import {
  buildAutomodPunishmentUI,
  createInactivityManager,
} from '@/commands/automod/ui/punishment/MainUI';
import {
  buildExcludeRolesSuccessUI,
  buildExcludeRolesErrorUI,
} from '@/commands/automod/ui/punishment/ExcludeRolesUI';
import {
  buildExcludeChannelsSuccessUI,
  buildExcludeChannelsErrorUI,
} from '@/commands/automod/ui/punishment/ExcludeChannelsUI';
import {
  getAutomodRules,
  setAutomodRulePunishment,
  type AutomodPunishment,
  type AutomodTriggerType,
} from '@/commands/automod/db/automodDb';
import { getPunishmentActionType } from '@/commands/automod/utils/punishmentMapping';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { automodSettings } from '@/db/schema';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildAutomodTimeoutUI } from '@/commands/automod/ui/punishment/TimeoutUI';

// Store inactivity managers and interaction context per message/interaction ID
const inactivityManagers = new Map<
  string,
  {
    manager: ReturnType<typeof createInactivityManager>;
    interaction: any;
    client: any;
    guild: any;
    user: any;
  }
>();

async function fetchRulesForUI(guildId: string) {
  const rows = await getAutomodRules(guildId);
  return rows.map((r) => ({
    triggerType: r.triggerType,
    punishment: r.punishment ?? 'warn',
    enabled: r.enabled ?? true,
  }));
}

async function updateUIOnTimeout(messageId: string) {
  const context = inactivityManagers.get(messageId);
  if (!context) return;

  try {
    const rules = await fetchRulesForUI(context.guild.id);

    await context.interaction.editReply({
      components: [
        buildAutomodPunishmentUI(context.client, context.guild, context.user, rules, true),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (error) {
    logger.error('Failed to update UI on timeout:', error);
  }
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  try {
    // Guard: must be in a guild
    if (!interaction.guild) {
      return interaction.reply(
        buildSimpleReply('This command can only be used in a server.', true),
      );
    }

    const rules = await fetchRulesForUI(interaction.guild.id);
    const messageId = interaction.id;

    const manager = createInactivityManager(updateUIOnTimeout, messageId);

    inactivityManagers.set(messageId, {
      manager,
      interaction,
      client: interaction.client,
      guild: interaction.guild,
      user: interaction.user,
    });

    return interaction.reply({
      components: [
        buildAutomodPunishmentUI(
          interaction.client,
          interaction.guild,
          interaction.user,
          rules,
          manager.isSessionTimedOut(),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (error) {
    logger.error('Failed to execute automod punishment slash command:', error);
    return interaction.reply(
      buildErrorReply('Command Failed', 'An error occurred while loading the punishment settings'),
    );
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  try {
    // Guard: must be in a guild
    if (!message.guild) {
      return message.reply('This command can only be used in a server.');
    }

    const rules = await fetchRulesForUI(message.guild.id);
    const messageId = message.id;

    // We need to hold a reference to the bot's reply so we can edit it on timeout.
    // Send the reply first, then register the inactivity manager.
    const sentMessage = await message.reply({
      components: [
        buildAutomodPunishmentUI(message.client, message.guild, message.author, rules, false),
      ],
      flags: MessageFlags.IsComponentsV2,
    });

    const manager = createInactivityManager(updateUIOnTimeout, sentMessage.id);

    // Register using the SENT message's ID (not the triggering message's ID),
    // because button/select interactions reference the bot's reply message ID.
    inactivityManagers.set(sentMessage.id, {
      manager,
      // Wrap editReply to match the slash-command interface used by updateUIOnTimeout
      interaction: {
        editReply: (opts: any) => sentMessage.edit(opts),
      },
      client: message.client,
      guild: message.guild,
      user: message.author,
    });

    return sentMessage;
  } catch (error) {
    logger.error('Failed to execute automod punishment prefix command:', error);
    return message.reply(
      buildErrorReply('Command Failed', 'An error occurred while loading the punishment settings'),
    );
  }
}

/**
 * SELECT MENU HANDLER — called from src/index.ts
 * Handles: automod_punishment_<triggerType>
 */
export async function handleAutomodPunishmentSelect(interaction: any): Promise<boolean> {
  if (!interaction.isStringSelectMenu()) return false;

  const id: string = interaction.customId;
  if (!id.startsWith('automod_punishment_')) return false;

  const messageId = interaction.message.id;
  const context = inactivityManagers.get(messageId);
  const inactivityMgr = context?.manager;

  // Check if session is timed out
  if (inactivityMgr?.isSessionTimedOut?.()) {
    await interaction.reply({
      components: [buildAutomodTimeoutUI(interaction.client, interaction.user)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  // Reset inactivity timer on interaction
  inactivityMgr?.resetInactivityTimer?.();

  const triggerType = id.replace('automod_punishment_', '') as AutomodTriggerType;
  const punishment = interaction.values[0] as AutomodPunishment;
  const guildId = interaction.guild?.id;

  if (!guildId) return false;

  try {
    // Update database
    await setAutomodRulePunishment(guildId, triggerType, punishment);

    // Get the Discord rule and update it
    const rules = await getAutomodRules(guildId);
    const rule = rules.find((r) => r.triggerType === triggerType);

    if (rule?.discordRuleId) {
      const actionType = getPunishmentActionType(punishment);
      if (actionType) {
        logger.info(
          `[Punishment] Updating Discord rule ${rule.discordRuleId} action to ${actionType}`,
        );
        await interaction.guild.autoModerationRules
          .edit(rule.discordRuleId, { actions: [{ type: actionType }] })
          .catch((err: any) => logger.error('[Punishment] Failed to update Discord rule:', err));
      }
    }

    const allRules = await getAutomodRules(guildId);

    await interaction.deferUpdate();
    await interaction.editReply({
      components: [
        buildAutomodPunishmentUI(
          interaction.client,
          interaction.guild,
          interaction.user,
          allRules,
          inactivityMgr?.isSessionTimedOut?.() ?? false,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (error) {
    logger.error('[Punishment] Failed to update punishment:', error);
  }

  return true;
}

/**
 * ROLE SELECT HANDLER — Exclude roles from AutoMod
 * Handles: automod_exclude_roles
 */
export async function handleAutomodExcludeRoles(interaction: any): Promise<boolean> {
  if (!interaction.isRoleSelectMenu()) return false;

  const id: string = interaction.customId;
  if (id !== 'automod_exclude_roles') return false;

  const selectedRoleIds = interaction.values;
  const guildId = interaction.guild?.id;

  if (!guildId) return false;

  try {
    const rules = await getAutomodRules(guildId);
    for (const rule of rules) {
      if (!rule.discordRuleId) continue;

      await interaction.guild.autoModerationRules
        .edit(rule.discordRuleId, { exemptRoles: selectedRoleIds })
        .catch(() => null);

      await db
        .update(automodSettings)
        .set({ exemptRoles: selectedRoleIds })
        .where(eq(automodSettings.id, rule.id));
    }

    await interaction.reply({
      components: [buildExcludeRolesSuccessUI(selectedRoleIds, interaction.client)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  } catch (error) {
    logger.error('Failed to handle exclude roles:', error);
    await interaction.reply({
      components: [buildExcludeRolesErrorUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  return true;
}

/**
 * CHANNEL SELECT HANDLER — Exclude channels from AutoMod
 * Handles: automod_exclude_channels
 */
export async function handleAutomodExcludeChannels(interaction: any): Promise<boolean> {
  if (!interaction.isChannelSelectMenu()) return false;

  const id: string = interaction.customId;
  if (id !== 'automod_exclude_channels') return false;

  const selectedChannelIds = interaction.values;
  const guildId = interaction.guild?.id;

  if (!guildId) return false;

  try {
    const rules = await getAutomodRules(guildId);
    for (const rule of rules) {
      if (!rule.discordRuleId) continue;

      await interaction.guild.autoModerationRules
        .edit(rule.discordRuleId, { exemptChannels: selectedChannelIds })
        .catch(() => null);

      await db
        .update(automodSettings)
        .set({ exemptChannels: selectedChannelIds.length > 0 ? selectedChannelIds : null })
        .where(eq(automodSettings.id, rule.id));
    }

    await interaction.reply({
      components: [buildExcludeChannelsSuccessUI(selectedChannelIds, interaction.client)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  } catch (error) {
    logger.error('Failed to handle exclude channels:', error);
    await interaction.reply({
      components: [buildExcludeChannelsErrorUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  return true;
}

/**
 * BUTTON HANDLER — Refresh timed-out session
 * Handles: automod_punishment_refresh
 */
export async function handleAutomodPunishmentRefresh(interaction: any): Promise<boolean> {
  if (!interaction.isButton()) return false;

  const id: string = interaction.customId;
  if (id !== 'automod_punishment_refresh') return false;

  const messageId = interaction.message.id;
  const context = inactivityManagers.get(messageId);
  const inactivityMgr = context?.manager;

  // Refresh the session (clears timeout state, restarts timer)
  inactivityMgr?.refreshSession?.();

  const rules = await fetchRulesForUI(interaction.guild.id);

  await interaction.deferUpdate();
  await interaction.editReply({
    components: [
      buildAutomodPunishmentUI(
        interaction.client,
        interaction.guild,
        interaction.user,
        rules,
        false, // Session is now active
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });

  return true;
}
