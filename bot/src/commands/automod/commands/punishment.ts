import { MessageFlags } from 'discord.js';
import { buildAutomodPunishmentUI } from '@/commands/automod/ui/punishment/MainUI';
import {
  getAutomodRules,
  setAutomodRulePunishment,
  type AutomodPunishment,
  type AutomodTriggerType,
} from '@/commands/automod/db/automodDb';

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
  return interaction.reply({
    components: [
      buildAutomodPunishmentUI(interaction.client, interaction.guild, interaction.user, rules),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const rules = await fetchRulesForUI(message.guild.id);
  return message.reply({
    components: [buildAutomodPunishmentUI(message.client, message.guild, message.author, rules)],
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

  const triggerType = id.replace('automod_punishment_', '') as AutomodTriggerType;
  const punishment = interaction.values[0] as AutomodPunishment;
  const guildId = interaction.guild?.id;

  if (!guildId) return false;

  await setAutomodRulePunishment(guildId, triggerType, punishment);

  const rules = await fetchRulesForUI(guildId);

  await interaction.deferUpdate();
  await interaction.editReply({
    components: [
      buildAutomodPunishmentUI(interaction.client, interaction.guild, interaction.user, rules),
    ],
    flags: MessageFlags.IsComponentsV2,
  });

  return true;
}
