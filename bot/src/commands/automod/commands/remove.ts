import {
  buildErrorReply,
  buildSuccessReply,
  buildErrorReplyForPrefix,
  buildSuccessReplyForPrefix,
} from '@/commands/automod/ui/ErrorUI';
import { getAutomodRules, deleteAutomodRule } from '@/commands/automod/db/automodDb';
import { logger } from '@/utils/logger';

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
    logger.info(`[Remove] Attempting to remove rule type: ${ruleType} for guild: ${guildId}`);

    if (!VALID_RULES.includes(ruleType)) {
      logger.warn(`[Remove] Invalid rule type requested: ${ruleType}`);
      return interaction.reply(
        buildErrorReply('Invalid Rule Type', `Valid rules: ${VALID_RULES.join(', ')}`),
      );
    }

    // Check if rule exists
    const existingRules = await getAutomodRules(guildId);
    logger.info(`[Remove] Found ${existingRules.length} existing rules for guild`);
    const rule = existingRules.find((r) => r.triggerType === ruleType);

    if (!rule) {
      logger.warn(`[Remove] Rule type ${ruleType} not found in database for guild ${guildId}`);
      return interaction.reply(
        buildErrorReply(
          `${RULE_NAMES[ruleType]} Not Found`,
          'This rule is not configured for this server.',
        ),
      );
    }

    logger.info(`[Remove] Found rule ${rule.id} with Discord ID: ${rule.discordRuleId || 'none'}`);

    // Delete the rule
    if (rule.discordRuleId) {
      try {
        logger.info(`[Remove] Deleting Discord rule: ${rule.discordRuleId}`);
        await interaction.guild.autoModerationRules.delete(rule.discordRuleId);
        logger.info(`[Remove] Successfully deleted Discord rule`);
      } catch (discordError) {
        logger.error(`[Remove] Failed to delete Discord rule ${rule.discordRuleId}:`, discordError);
      }
    } else {
      logger.info(`[Remove] No Discord rule ID, skipping Discord deletion`);
    }

    logger.info(`[Remove] Deleting database rule: ${rule.id}`);
    await deleteAutomodRule(rule.id);
    logger.info(`[Remove] Successfully deleted database rule`);

    return interaction.reply(
      buildSuccessReply(
        `${RULE_NAMES[ruleType]} Removed`,
        'This rule has been successfully removed from your server.',
      ),
    );
  } catch (error) {
    logger.error('[Remove] Error occurred:', error);
    return interaction.reply(
      buildErrorReply('Failed to Remove Rule', 'An error occurred while removing the rule'),
    );
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  try {
    const ruleType = args[0]?.toLowerCase();
    const guildId = message.guild.id;
    logger.info(
      `[Remove PREFIX] Attempting to remove rule type: ${ruleType} for guild: ${guildId}`,
    );

    if (!ruleType) {
      logger.warn(`[Remove PREFIX] No rule type provided`);
      return message.reply(
        buildErrorReplyForPrefix('Invalid Rule Type', `Valid rules: ${VALID_RULES.join(', ')}`),
      );
    }

    if (!VALID_RULES.includes(ruleType)) {
      logger.warn(`[Remove PREFIX] Invalid rule type requested: ${ruleType}`);
      return message.reply(
        buildErrorReplyForPrefix('Invalid Rule Type', `Valid rules: ${VALID_RULES.join(', ')}`),
      );
    }

    // Check if rule exists
    const existingRules = await getAutomodRules(guildId);
    logger.info(`[Remove PREFIX] Found ${existingRules.length} existing rules for guild`);
    const rule = existingRules.find((r) => r.triggerType === ruleType);

    if (!rule) {
      logger.warn(
        `[Remove PREFIX] Rule type ${ruleType} not found in database for guild ${guildId}`,
      );
      return message.reply(
        buildErrorReplyForPrefix(
          `${RULE_NAMES[ruleType]} Not Found`,
          'This rule is not configured for this server.',
        ),
      );
    }

    logger.info(
      `[Remove PREFIX] Found rule ${rule.id} with Discord ID: ${rule.discordRuleId || 'none'}`,
    );

    // Delete the rule
    if (rule.discordRuleId) {
      try {
        logger.info(`[Remove PREFIX] Deleting Discord rule: ${rule.discordRuleId}`);
        await message.guild.autoModerationRules.delete(rule.discordRuleId);
        logger.info(`[Remove PREFIX] Successfully deleted Discord rule`);
      } catch (discordError) {
        logger.error(
          `[Remove PREFIX] Failed to delete Discord rule ${rule.discordRuleId}:`,
          discordError,
        );
      }
    } else {
      logger.info(`[Remove PREFIX] No Discord rule ID, skipping Discord deletion`);
    }

    logger.info(`[Remove PREFIX] Deleting database rule: ${rule.id}`);
    await deleteAutomodRule(rule.id);
    logger.info(`[Remove PREFIX] Successfully deleted database rule`);

    return message.reply(
      buildSuccessReplyForPrefix(
        `${RULE_NAMES[ruleType]} Removed`,
        'This rule has been successfully removed from your server.',
      ),
    );
  } catch (error) {
    logger.error('[Remove PREFIX] Error occurred:', error);
    return message.reply(buildErrorReplyForPrefix('Failed to Remove Rule', 'An error occurred'));
  }
}
