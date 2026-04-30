import { MessageFlags } from 'discord.js';
import { buildAutomodPunishmentUI, createInactivityManager } from '@/commands/automod/ui/punishment/MainUI';
import {
  getAutomodRules,
  setAutomodRulePunishment,
  type AutomodPunishment,
  type AutomodTriggerType,
} from '@/commands/automod/db/automodDb';

// Store inactivity managers per message/interaction ID
const inactivityManagers = new Map<string, ReturnType<typeof createInactivityManager>>();

async function fetchRulesForUI(guildId: string) {
  const rows = await getAutomodRules(guildId);
  return rows.map((r) => ({
    triggerType: r.triggerType,
    punishment: r.punishment ?? 'warn',
    enabled: r.enabled ?? true,
  }));
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const rules = await fetchRulesForUI(interaction.guild.id);
  const inactivityMgr = createInactivityManager();
  const messageId = interaction.id;
  
  inactivityManagers.set(messageId, inactivityMgr);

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
  const inactivityMgr = createInactivityManager();
  const messageId = message.id;
  
  inactivityManagers.set(messageId, inactivityMgr);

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
  const inactivityMgr = inactivityManagers.get(messageId);

  // Check if session is timed out
  if (inactivityMgr?.isSessionTimedOut?.()) {
    await interaction.reply({
      content: 'Your session has timed out. Please use `/automod punishment` to make new changes.',
      flags: MessageFlags.Ephemeral,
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
 * BUTTON HANDLER — Refresh Session Button
 * Handles: automod_punishment_refresh
 */
export async function handleAutomodPunishmentRefresh(interaction: any): Promise<boolean> {
  if (!interaction.isButton()) return false;

  const id: string = interaction.customId;
  if (id !== 'automod_punishment_refresh') return false;

  const messageId = interaction.message.id;
  const inactivityMgr = inactivityManagers.get(messageId);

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
