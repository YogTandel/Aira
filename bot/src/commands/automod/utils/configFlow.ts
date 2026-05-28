import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import { deleteAutomodRules, saveAutomodRule } from '@/commands/automod/db/automodDb';
import { buildAutomodConfigProgressUI } from '@/commands/automod/ui/config/ProgressUI';
import { buildAutomodConfigCompletedUI } from '@/commands/automod/ui/config/CompletedUI';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

/**
 * Discord trigger types:
 *   KEYWORD = 1 | SPAM = 3 | KEYWORD_PRESET = 4 | MENTION_SPAM = 5
 *
 * Discord keyword preset types:
 *   PROFANITY = 1 | SEXUAL_CONTENT = 2 | SLURS = 3
 *
 * Discord event types:
 *   MESSAGE_SEND = 1 | MEMBER_UPDATE = 2
 *
 * Discord action types:
 *   BLOCK_MESSAGE = 1 | SEND_ALERT = 2 | TIMEOUT = 3
 */
const AUTOMOD_RULES = [
  {
    name: 'Anti Spam',
    eventType: 1,
    triggerType: 3,
    triggerMetadata: undefined as any,
    actions: [{ type: 1 }],
    dbTriggerType: 'spam' as const,
    dbTriggerMetadata: null as any,
  },
  {
    name: 'Mention Spam',
    eventType: 1,
    triggerType: 5,
    triggerMetadata: { mentionTotalLimit: 5, mentionRaidProtectionEnabled: true },
    actions: [{ type: 1 }],
    dbTriggerType: 'mention_spam' as const,
    dbTriggerMetadata: { mention_total_limit: 5 },
  },
  {
    name: 'Bad Words Filter',
    eventType: 1,
    triggerType: 4,
    triggerMetadata: { presets: [1, 2, 3] },
    actions: [{ type: 1 }],
    dbTriggerType: 'keyword_preset' as const,
    dbTriggerMetadata: { presets: [1, 2, 3] },
  },
  {
    name: 'Anti Links',
    eventType: 1,
    triggerType: 1,
    triggerMetadata: {
      keywordFilter: ['http://*', 'https://*', 'www.*'],
      regexPatterns: ['https?://\\S+'],
    },
    actions: [{ type: 1 }],
    dbTriggerType: 'keyword' as const,
    dbTriggerMetadata: {
      keyword_filter: ['http://*', 'https://*', 'www.*'],
      regex_patterns: ['https?://\\S+'],
    },
  },
];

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
  for (let idx = 0; idx < AUTOMOD_RULES.length; idx++) {
    const ruleDef = AUTOMOD_RULES[idx];
    const step = idx + 2; // steps 2, 3, 4, 5

    await i.editReply({
      components: [buildAutomodConfigProgressUI(i.client, step, i.user)],
      flags: MessageFlags.IsComponentsV2,
    });

    try {
      const createOptions: any = {
        name: ruleDef.name,
        eventType: ruleDef.eventType,
        triggerType: ruleDef.triggerType,
        actions: ruleDef.actions,
        enabled: true,
      };

      if (ruleDef.triggerMetadata !== undefined) {
        createOptions.triggerMetadata = ruleDef.triggerMetadata;
      }

      let discordRule;
      try {
        discordRule = await guild.autoModerationRules.create(createOptions);
      } catch (createErr: any) {
        // If rule already exists (MAX_RULES_OF_TYPE_EXCEEDED), fetch it instead
        if (createErr?.message?.includes('AUTO_MODERATION_MAX_RULES_OF_TYPE_EXCEEDED')) {
          logger.info(
            `[Automod] Rule "${ruleDef.name}" already exists on Discord, fetching existing rule...`,
          );
          const existingRules = await guild.autoModerationRules.fetch();
          const existingRule = existingRules.find(
            (r: any) => r.triggerType === ruleDef.triggerType,
          );

          if (existingRule) {
            logger.info(
              `[Automod] Found existing Discord rule for "${ruleDef.name}" (ID: ${existingRule.id})`,
            );
            discordRule = existingRule;
          } else {
            throw createErr;
          }
        } else {
          throw createErr;
        }
      }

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
