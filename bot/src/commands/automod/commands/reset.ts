import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { buildAutomodResetTimeoutUI } from '@/commands/automod/ui/reset/TimeoutUI';
import { buildAutomodResetConfirmUI } from '@/commands/automod/ui/reset/ConfirmUI';
import { getAutomodRules, deleteAutomodRule } from '@/commands/automod/db/automodDb';
import { buildAutomodResetCancelledUI } from '@/commands/automod/ui/reset/CancelledUI';
import { buildAutomodResetCompletedUI } from '@/commands/automod/ui/reset/CompletedUI';

const RULE_NAMES: Record<string, string> = {
  spam: 'Anti Spam',
  mention_spam: 'Mention Spam',
  keyword_preset: 'Bad Words Filter',
  keyword: 'Anti Links',
};

/**
 * Helper function to perform reset
 */
async function performReset(interaction: any, guildId: string) {
  try {
    logger.info(`[Reset] Performing reset for guild: ${guildId}`);

    const existingRules = await getAutomodRules(guildId);
    logger.info(`[Reset] Found ${existingRules.length} existing rules for guild`);

    const removedRules: string[] = [];

    for (const rule of existingRules) {
      try {
        logger.info(`[Reset] Processing rule: ${rule.triggerType} (ID: ${rule.id})`);

        if (rule.discordRuleId) {
          try {
            logger.info(`[Reset] Deleting Discord rule: ${rule.discordRuleId}`);
            await interaction.guild.autoModerationRules.delete(rule.discordRuleId);
            logger.info(`[Reset] Successfully deleted Discord rule`);
          } catch (discordError) {
            logger.error(
              `[Reset] Failed to delete Discord rule ${rule.discordRuleId}:`,
              discordError,
            );
          }
        }

        logger.info(`[Reset] Deleting database rule: ${rule.id}`);
        await deleteAutomodRule(rule.id);
        logger.info(`[Reset] Successfully deleted database rule`);

        removedRules.push(RULE_NAMES[rule.triggerType] || rule.triggerType);
      } catch (error) {
        logger.error(`[Reset] Error processing rule ${rule.id}:`, error);
      }
    }

    logger.info(`[Reset] Reset complete. Removed: ${removedRules.length}`);
    return removedRules;
  } catch (error) {
    logger.error('[Reset] Error during reset:', error);
    throw error;
  }
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  try {
    const guildId = interaction.guild.id;
    logger.info(`[Reset] Starting reset flow for guild: ${guildId}`);

    // Show confirmation UI
    const confirmUI = await buildAutomodResetConfirmUI(interaction.client, guildId);
    await interaction.reply({
      components: [confirmUI],
      flags: MessageFlags.IsComponentsV2,
    });

    const msg = await interaction.fetchReply();
    let finished = false;

    const collector = msg.createMessageComponentCollector({ time: 180000 });

    collector.on('collect', async (i: any) => {
      if (i.user.id !== interaction.user.id) {
        return i.reply(
          buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
        );
      }

      if (i.customId === 'automod_reset_confirm') {
        finished = true;
        collector.stop();

        try {
          const removedRules = await performReset(i, guildId);
          const completedUI = buildAutomodResetCompletedUI(i.client, i.user, removedRules);

          return i.update({
            components: [completedUI],
            flags: MessageFlags.IsComponentsV2,
          });
        } catch (error) {
          logger.error('[Reset] Error during confirm:', error);
          return i.reply(
            buildErrorReply('Failed to Reset', 'An error occurred while resetting rules'),
          );
        }
      }

      if (i.customId === 'automod_reset_cancel') {
        finished = true;
        collector.stop();

        return i.update({
          components: [buildAutomodResetCancelledUI(i.client, i.user)],
          flags: MessageFlags.IsComponentsV2,
        });
      }
    });

    collector.on('end', async (_: any, reason: any) => {
      if (!finished && reason === 'time') {
        await msg.edit({
          components: [buildAutomodResetTimeoutUI(interaction.client, interaction.user)],
          flags: MessageFlags.IsComponentsV2,
        });
      }
    });
  } catch (error) {
    logger.error('[Reset] Error occurred:', error);
    return interaction.reply(buildErrorReply('Failed to Reset', 'An error occurred'));
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  try {
    const guildId = message.guild.id;
    logger.info(`[Reset PREFIX] Starting reset flow for guild: ${guildId}`);

    // Show confirmation UI
    const confirmUI = await buildAutomodResetConfirmUI(message.client, guildId);
    const msg = await message.reply({
      components: [confirmUI],
      flags: MessageFlags.IsComponentsV2,
    });

    let finished = false;

    const collector = msg.createMessageComponentCollector({ time: 180000 });

    collector.on('collect', async (i: any) => {
      if (i.user.id !== message.author.id) {
        return i.reply(
          buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
        );
      }

      if (i.customId === 'automod_reset_confirm') {
        finished = true;
        collector.stop();

        try {
          const removedRules = await performReset(i, guildId);
          const completedUI = buildAutomodResetCompletedUI(i.client, i.user, removedRules);

          return i.update({
            components: [completedUI],
            flags: MessageFlags.IsComponentsV2,
          });
        } catch (error) {
          logger.error('[Reset PREFIX] Error during confirm:', error);
          return i.reply(
            buildErrorReply('Failed to Reset', 'An error occurred while resetting rules'),
          );
        }
      }

      if (i.customId === 'automod_reset_cancel') {
        finished = true;
        collector.stop();

        return i.update({
          components: [buildAutomodResetCancelledUI(i.client, i.user)],
          flags: MessageFlags.IsComponentsV2,
        });
      }
    });

    collector.on('end', async (_: any, reason: any) => {
      if (!finished && reason === 'time') {
        await msg.edit({
          components: [buildAutomodResetTimeoutUI(message.client, message.author)],
          flags: MessageFlags.IsComponentsV2,
        });
      }
    });
  } catch (error) {
    logger.error('[Reset PREFIX] Error occurred:', error);
    return message.reply(buildErrorReply('Failed to Reset', 'An error occurred'));
  }
}
