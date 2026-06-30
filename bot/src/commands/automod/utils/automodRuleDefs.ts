import { logger } from '@/utils/logger';

import {
  getAutomodRules,
  saveAutomodRule,
  setAutomodRuleDiscordId,
  type AutomodTriggerType,
} from '@/commands/automod/db/automodDb';

export type AutomodRuleDefinition = {
  name: string;
  eventType: number;
  triggerType: number;
  triggerMetadata?: Record<string, unknown>;
  actions: Array<{ type: number; metadata?: Record<string, string | number> }>;
  dbTriggerType: AutomodTriggerType;
  dbTriggerMetadata: object | null;
};

/**
 * Discord trigger types:
 *   KEYWORD = 1 | SPAM = 3 | KEYWORD_PRESET = 4 | MENTION_SPAM = 5
 */
export const AUTOMOD_RULE_DEFS: Record<AutomodTriggerType, AutomodRuleDefinition> = {
  spam: {
    name: 'Anti Spam',
    eventType: 1,
    triggerType: 3,
    triggerMetadata: undefined,
    actions: [{ type: 1 }],
    dbTriggerType: 'spam',
    dbTriggerMetadata: null,
  },
  mention_spam: {
    name: 'Mention Spam',
    eventType: 1,
    triggerType: 5,
    triggerMetadata: { mentionTotalLimit: 5, mentionRaidProtectionEnabled: true },
    actions: [{ type: 1 }],
    dbTriggerType: 'mention_spam',
    dbTriggerMetadata: { mention_total_limit: 5 },
  },
  keyword_preset: {
    name: 'Bad Words Filter',
    eventType: 1,
    triggerType: 4,
    triggerMetadata: { presets: [1, 2, 3] },
    actions: [{ type: 1 }],
    dbTriggerType: 'keyword_preset',
    dbTriggerMetadata: { presets: [1, 2, 3] },
  },
  keyword: {
    name: 'Anti Links',
    eventType: 1,
    triggerType: 1,
    triggerMetadata: {
      keywordFilter: ['http://*', 'https://*', 'www.*'],
      regexPatterns: ['https?://\\S+'],
    },
    actions: [{ type: 1 }],
    dbTriggerType: 'keyword',
    dbTriggerMetadata: {
      keyword_filter: ['http://*', 'https://*', 'www.*'],
      regex_patterns: ['https?://\\S+'],
    },
  },
};

/** Order used by full setup flow */
export const AUTOMOD_RULES_LIST: AutomodRuleDefinition[] = [
  AUTOMOD_RULE_DEFS.spam,
  AUTOMOD_RULE_DEFS.mention_spam,
  AUTOMOD_RULE_DEFS.keyword_preset,
  AUTOMOD_RULE_DEFS.keyword,
];

export function getAutomodCreateErrorMessage(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);

  if (msg.includes('Missing Permissions') || msg.includes('50013')) {
    return 'I need **Manage Server** permission to create AutoMod rules.';
  }

  if (msg.includes('AUTO_MODERATION_MAX_RULES_OF_TYPE_EXCEEDED')) {
    return 'Discord already has an AutoMod rule of this type in this server.';
  }

  if (msg.includes('AUTO_MODERATION_NOT_ENABLED')) {
    return 'AutoMod is not enabled for this server tier.';
  }

  return 'Failed to create the AutoMod rule on Discord.';
}

export async function createOrFetchDiscordAutomodRule(guild: any, ruleDef: AutomodRuleDefinition) {
  const createOptions: Record<string, unknown> = {
    name: ruleDef.name,
    eventType: ruleDef.eventType,
    triggerType: ruleDef.triggerType,
    actions: ruleDef.actions,
    enabled: true,
  };

  if (ruleDef.triggerMetadata !== undefined) {
    createOptions.triggerMetadata = ruleDef.triggerMetadata;
  }

  try {
    return await guild.autoModerationRules.create(createOptions);
  } catch (createErr: any) {
    if (createErr?.message?.includes('AUTO_MODERATION_MAX_RULES_OF_TYPE_EXCEEDED')) {
      logger.info(
        `[Automod] Rule "${ruleDef.name}" already exists on Discord, fetching existing rule...`,
      );
      const existingRules = await guild.autoModerationRules.fetch();
      const existingRule = existingRules.find((r: any) => r.triggerType === ruleDef.triggerType);

      if (existingRule) {
        return existingRule;
      }
    }

    throw createErr;
  }
}

export async function provisionAutomodRule(guild: any, triggerType: AutomodTriggerType) {
  const ruleDef = AUTOMOD_RULE_DEFS[triggerType];
  const discordRule = await createOrFetchDiscordAutomodRule(guild, ruleDef);

  await saveAutomodRule({
    guildId: guild.id,
    discordRuleId: discordRule.id,
    name: ruleDef.name,
    triggerType: ruleDef.dbTriggerType,
    triggerMetadata: ruleDef.dbTriggerMetadata,
    actions: [{ type: 'block_message' }],
  });

  return discordRule;
}

/** Backfill Discord rules for DB rows created before API integration */
export async function repairMissingDiscordRules(guild: any) {
  const rules = await getAutomodRules(guild.id);
  let repaired = 0;

  for (const rule of rules) {
    if (rule.discordRuleId) continue;

    const ruleDef = AUTOMOD_RULE_DEFS[rule.triggerType as AutomodTriggerType];
    if (!ruleDef) continue;

    try {
      const discordRule = await createOrFetchDiscordAutomodRule(guild, ruleDef);
      await setAutomodRuleDiscordId(rule.id, discordRule.id);
      repaired++;
    } catch (err) {
      logger.warn(`[Automod] Failed to repair rule ${rule.triggerType} in ${guild.id}`, err);
    }
  }

  return repaired;
}

/** Count active Discord AutoMod rules across all guilds (badge needs 100+) */
export async function countDiscordAutomodRules(client: any) {
  let total = 0;

  for (const guild of client.guilds.cache.values()) {
    try {
      const rules = await guild.autoModerationRules.fetch();
      total += rules.size;
    } catch {
      // skip guilds the bot cannot access
    }
  }

  return total;
}
