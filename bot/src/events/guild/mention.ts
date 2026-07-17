import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import {
  countMessageMentions,
  hasMentionContent,
  isMassMentionInOneMessage,
  isWhitelistedForProtection,
  shouldPunishForCount,
} from '@/commands/security/antinuke/utils/antinukeLimit';

/**
 * Mention antinuke — two triggers:
 * 1. Mass ping in ONE message: @user @user @user @user
 * 2. Repeated pings across messages within 10s: @user → @user → @user → @user
 * 3. @everyone/@here without permission (instant, like arrkiii)
 */
export default async function mentionHandler(message: any) {
  try {
    if (!message.guild || message.author.bot) return;
    if (!hasMentionContent(message)) return;

    const user = message.author;
    const config = await handleAntinuke(message.guild, user, 'mention');
    if (!config) return;

    if (await isWhitelistedForProtection(message.guild, user.id, 'mention')) return;

    const mentionCount = countMessageMentions(message);

    const punish = async () => {
      await message.delete().catch(() => null);
      await applyPunishment(message.guild, user.id, config.punishment);
    };

    // Limit 0 or mass ping in a single message → punish immediately
    if (config.limit === 0 || isMassMentionInOneMessage(message, config.limit)) {
      await punish();
      logger.info(`🚨 Mention spam → ${user.tag} (${mentionCount} pings in one message)`);
      return;
    }

    // Separate messages: each mention message adds 1 strike in the 10s window
    const strikes = await trackAction(message.guild.id, user.id, 'mention');
    if (shouldPunishForCount(config, strikes)) {
      await punish();
      logger.info(`🚨 Mention spam → ${user.tag} (${strikes} mention messages in window)`);
    }
  } catch (err) {
    logger.error('Antinuke mention error:', err);
  }
}
