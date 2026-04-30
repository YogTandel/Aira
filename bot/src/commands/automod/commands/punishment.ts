import { MessageFlags } from 'discord.js';
import { buildAutomodPunishmentUI, createInactivityManager } from '@/commands/automod/ui/punishment/MainUI';
import { buildExcludeRolesSuccessUI, buildExcludeRolesErrorUI } from '@/commands/automod/ui/punishment/ExcludeRolesUI';
import { buildExcludeChannelsSuccessUI, buildExcludeChannelsErrorUI } from '@/commands/automod/ui/punishment/ExcludeChannelsUI';
import { buildAutomodTimeoutUI } from '@/commands/automod/ui/punishment/TimeoutUI';
import { db } from '@/db';
import { automodSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import {
  getAutomodRules,
  setAutomodRulePunishment,
  type AutomodPunishment,
  type AutomodTriggerType,
} from '@/commands/automod/db/automodDb';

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
    const interactionToUpdate = context.interaction;

    await interactionToUpdate.editReply({
      components: [
        buildAutomodPunishmentUI(
          context.client,
          context.guild,
          context.user,
          rules,
          true, // Mark as timed out
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (error) {
    console.error('Failed to update UI on timeout:', error);
  }
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const rules = await fetchRulesForUI(interaction.guild.id);
  const messageId = interaction.id;
  
  // Create manager with timeout callback
  const manager = createInactivityManager(updateUIOnTimeout, messageId);
  const inactivityMgr = manager;

  inactivityManagers.set(messageId, {
    manager: inactivityMgr,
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
        inactivityMgr.isSessionTimedOut(),
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const rules = await fetchRulesForUI(message.guild.id);
  const messageId = message.id;

  // Create manager with timeout callback
  const manager = createInactivityManager(updateUIOnTimeout, messageId);
  const inactivityMgr = manager;

  inactivityManagers.set(messageId, {
    manager: inactivityMgr,
    interaction: { editReply: (opts: any) => message.edit(opts) },
    client: message.client,
    guild: message.guild,
    user: message.author,
  });

  return message.reply({
    components: [
      buildAutomodPunishmentUI(
        message.client,
        message.guild,
        message.author,
        rules,
        inactivityMgr.isSessionTimedOut(),
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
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

  await setAutomodRulePunishment(guildId, triggerType, punishment);

  const rules = await fetchRulesForUI(guildId);

  await interaction.deferUpdate();
  await interaction.editReply({
    components: [
      buildAutomodPunishmentUI(
        interaction.client,
        interaction.guild,
        interaction.user,
        rules,
        inactivityMgr?.isSessionTimedOut?.() ?? false,
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });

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
  const guildId = interaction.guild.id;

  try {
    // Update all AutoMod rules with exempt roles
    const rules = await getAutomodRules(guildId);
    for (const rule of rules) {
      if (!rule.discordRuleId) continue;

      await interaction.guild.autoModerationRules
        .edit(rule.discordRuleId, { exemptRoles: selectedRoleIds })
        .catch(() => null);

      // Also update database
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
  const guildId = interaction.guild.id;

  try {
    // Update all AutoMod rules with exempt channels
    const rules = await getAutomodRules(guildId);
    for (const rule of rules) {
      if (!rule.discordRuleId) continue;

      await interaction.guild.autoModerationRules
        .edit(rule.discordRuleId, { exemptChannels: selectedChannelIds })
        .catch(() => null);

      // Also update database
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
    await interaction.reply({
      components: [buildExcludeChannelsErrorUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  return true;
}
export async function handleAutomodPunishmentRefresh(interaction: any): Promise<boolean> {
  if (!interaction.isButton()) return false;

  const id: string = interaction.customId;
  if (id !== 'automod_punishment_refresh') return false;

  const messageId = interaction.message.id;
  const context = inactivityManagers.get(messageId);
  const inactivityMgr = context?.manager;

  // Refresh the session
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
