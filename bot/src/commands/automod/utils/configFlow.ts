import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import { deleteAutomodRules, saveAutomodRule } from '@/commands/automod/db/automodDb';
import { buildAutomodConfigProgressUI } from '@/commands/automod/ui/config/ProgressUI';
import { buildAutomodConfigCompletedUI } from '@/commands/automod/ui/config/CompletedUI';
import {
  AUTOMOD_RULES_LIST,
  createOrFetchDiscordAutomodRule,
} from '@/commands/automod/utils/automodRuleDefs';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

export async function handleAutomodConfigFlow(interaction: any, i: any) {
  const guild = interaction.guild;
  const guildId = guild.id;

  // ── Step 1: Initializing ──────────────────────────────────────────────────
  await i.update({
    components: [buildAutomodConfigProgressUI(i.client, 1, i.user)],
    flags: MessageFlags.IsComponentsV2,
  });

  // Remove any previously configured Discord AutoMod rules
  try {
    const existing = await guild.autoModerationRules.fetch();
    for (const rule of existing.values()) {
      await rule.delete('Automod reconfigure').catch(() => null);
    }
  } catch {}

  // Remove existing DB records for this guild
  await deleteAutomodRules(guildId).catch(() => null);

  await delay(600);

  // ── Steps 2–5: One step per rule ─────────────────────────────────────────
  for (let idx = 0; idx < AUTOMOD_RULES_LIST.length; idx++) {
    const ruleDef = AUTOMOD_RULES_LIST[idx];
    const step = idx + 2;

    await i.editReply({
      components: [buildAutomodConfigProgressUI(i.client, step, i.user)],
      flags: MessageFlags.IsComponentsV2,
    });

    try {
      const discordRule = await createOrFetchDiscordAutomodRule(guild, ruleDef);

      await saveAutomodRule({
        guildId,
        discordRuleId: discordRule.id,
        name: ruleDef.name,
        triggerType: ruleDef.dbTriggerType,
        triggerMetadata: ruleDef.dbTriggerMetadata,
        actions: [{ type: 'block_message' }],
      });
    } catch (err) {
      logger.error(`[Automod] Failed to create rule "${ruleDef.name}"`, err);
    }

    await delay(400);
  }

  // ── Step 6: Finalizing ────────────────────────────────────────────────────
  await i.editReply({
    components: [buildAutomodConfigProgressUI(i.client, 6, i.user)],
    flags: MessageFlags.IsComponentsV2,
  });

  await delay(800);

  await i.editReply({
    components: [buildAutomodConfigCompletedUI(i.client, guild)],
    flags: MessageFlags.IsComponentsV2,
  });
}
