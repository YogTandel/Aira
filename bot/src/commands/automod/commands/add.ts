import {
  buildErrorReply,
  buildSuccessReply,
  buildErrorReplyForPrefix,
  buildSuccessReplyForPrefix,
} from '@/commands/automod/ui/ErrorUI';

import { logger } from '@/utils/logger';
import { getAutomodRules, createAutomodRule } from '@/commands/automod/db/automodDb';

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

    // Check if rule already exists
    const existingRules = await getAutomodRules(guildId);
    logger.info(`[Add] Found ${existingRules.length} existing rules for guild`);
    const ruleExists = existingRules.some((r) => r.triggerType === ruleType);

    if (ruleExists) {
      logger.warn(`[Add] Rule type ${ruleType} already exists for guild ${guildId}`);
      return interaction.reply(
        buildErrorReply(
          `${RULE_NAMES[ruleType]} Already Exists`,
          'This rule is already configured for this server.',
        ),
      );
    }

    // Create the rule
    logger.info(`[Add] Creating rule type: ${ruleType}`);
    await createAutomodRule(
      guildId,
      ruleType as 'spam' | 'mention_spam' | 'keyword_preset' | 'keyword',
    );
    logger.info(`[Add] Successfully created rule type: ${ruleType}`);

    return interaction.reply(
      buildSuccessReply(
        `${RULE_NAMES[ruleType]} Added`,
        'This rule has been successfully added to your server.',
      ),
    );
  } catch (error) {
    logger.error('[Add] Error occurred:', error);
    return interaction.reply(
      buildErrorReply('Failed to Add Rule', 'An error occurred while adding the rule'),
    );
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  try {
    const ruleType = args[0]?.toLowerCase();

    if (!ruleType || !VALID_RULES.includes(ruleType)) {
      return message.reply(
        buildErrorReplyForPrefix('Invalid Rule Type', `Valid rules: ${VALID_RULES.join(', ')}`),
      );
    }

    const guildId = message.guild.id;

    // Check if rule already exists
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

    // Create the rule
    await createAutomodRule(
      guildId,
      ruleType as 'spam' | 'mention_spam' | 'keyword_preset' | 'keyword',
    );

    return message.reply(
      buildSuccessReplyForPrefix(
        `${RULE_NAMES[ruleType]} Added`,
        'This rule has been successfully added to your server.',
      ),
    );
  } catch (error) {
    logger.error('Failed to add automod rule (prefix):', error);
    return message.reply(buildErrorReplyForPrefix('Failed to Add Rule', 'An error occurred'));
  }
}
