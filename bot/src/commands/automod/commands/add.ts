import {
  buildErrorReply,
  buildSuccessReply,
  buildErrorReplyForPrefix,
  buildSuccessReplyForPrefix,
} from '@/commands/automod/ui/ErrorUI';

import { logger } from '@/utils/logger';
import { getAutomodRules } from '@/commands/automod/db/automodDb';
import {
  getAutomodCreateErrorMessage,
  provisionAutomodRule,
} from '@/commands/automod/utils/automodRuleDefs';

const VALID_RULES = ['spam', 'mention_spam', 'keyword_preset', 'keyword'];
const RULE_NAMES: Record<string, string> = {
  spam: 'Anti Spam',
  mention_spam: 'Mention Spam',
  keyword_preset: 'Bad Words Filter',
  keyword: 'Anti Links',
};

export async function execute(interaction: any) {
  try {
    const ruleType = interaction.options.getString('rule_type');
    const guildId = interaction.guild.id;
    logger.info(`[Add] Attempting to add rule type: ${ruleType} for guild: ${guildId}`);

    if (!VALID_RULES.includes(ruleType)) {
      logger.warn(`[Add] Invalid rule type requested: ${ruleType}`);
      return interaction.reply(
        buildErrorReply('Invalid Rule Type', `Valid rules: ${VALID_RULES.join(', ')}`),
      );
    }

    const existingRules = await getAutomodRules(guildId);
    const ruleExists = existingRules.some((r) => r.triggerType === ruleType);

    if (ruleExists) {
      return interaction.reply(
        buildErrorReply(
          `${RULE_NAMES[ruleType]} Already Exists`,
          'This rule is already configured for this server.',
        ),
      );
    }

    await provisionAutomodRule(
      interaction.guild,
      ruleType as 'spam' | 'mention_spam' | 'keyword_preset' | 'keyword',
    );

    return interaction.reply(
      buildSuccessReply(
        `${RULE_NAMES[ruleType]} Added`,
        'This rule was created on Discord AutoMod and is now active.',
      ),
    );
  } catch (error) {
    logger.error('[Add] Error occurred:', error);
    return interaction.reply(
      buildErrorReply('Failed to Add Rule', getAutomodCreateErrorMessage(error)),
    );
  }
}

export async function executePrefix(message: any, args: string[]) {
  try {
    const ruleType = args[0]?.toLowerCase();

    if (!ruleType || !VALID_RULES.includes(ruleType)) {
      return message.reply(
        buildErrorReplyForPrefix('Invalid Rule Type', `Valid rules: ${VALID_RULES.join(', ')}`),
      );
    }

    const guildId = message.guild.id;
    const existingRules = await getAutomodRules(guildId);
    const ruleExists = existingRules.some((r) => r.triggerType === ruleType);

    if (ruleExists) {
      return message.reply(
        buildErrorReplyForPrefix(
          `${RULE_NAMES[ruleType]} Already Exists`,
          'This rule is already configured for this server.',
        ),
      );
    }

    await provisionAutomodRule(
      message.guild,
      ruleType as 'spam' | 'mention_spam' | 'keyword_preset' | 'keyword',
    );

    return message.reply(
      buildSuccessReplyForPrefix(
        `${RULE_NAMES[ruleType]} Added`,
        'This rule was created on Discord AutoMod and is now active.',
      ),
    );
  } catch (error) {
    logger.error('Failed to add automod rule (prefix):', error);
    return message.reply(
      buildErrorReplyForPrefix('Failed to Add Rule', getAutomodCreateErrorMessage(error)),
    );
  }
}
