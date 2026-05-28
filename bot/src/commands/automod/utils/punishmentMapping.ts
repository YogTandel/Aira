/**
 * Discord AutoMod Action Types:
 * 1 = BLOCK_MESSAGE: blocks a member's message
 * 2 = SEND_ALERT_MESSAGE: logs user content to a specified channel
 * 3 = TIMEOUT: timeout user (ONLY for KEYWORD and MENTION_SPAM trigger types)
 * 4 = BLOCK_MEMBER_INTERACTION: prevents a member from using text/voice/interactions
 */

export type AutomodPunishment = 'warn' | 'timeout';

/**
 * Maps our punishment types to Discord action types
 * warn = BLOCK_MESSAGE (action type 1)
 * timeout = TIMEOUT (action type 3, not available for all rule types)
 */
export const PUNISHMENT_TO_DISCORD_ACTION: Record<AutomodPunishment, number> = {
  warn: 1, // BLOCK_MESSAGE
  timeout: 3, // TIMEOUT
};

/**
 * Which Discord action types each trigger type supports
 * Based on Discord API documentation:
 * - KEYWORD (1): supports BLOCK_MESSAGE (1), SEND_ALERT (2), TIMEOUT (3), BLOCK_INTERACTION (4)
 * - SPAM (3): supports BLOCK_MESSAGE (1), SEND_ALERT (2)
 * - KEYWORD_PRESET (4): supports BLOCK_MESSAGE (1), SEND_ALERT (2)
 * - MENTION_SPAM (5): supports BLOCK_MESSAGE (1), SEND_ALERT (2), TIMEOUT (3), BLOCK_INTERACTION (4)
 */
export const TRIGGER_SUPPORTED_ACTIONS: Record<string, number[]> = {
  keyword: [1, 2, 3, 4], // Anti Links: supports BLOCK_MESSAGE, SEND_ALERT, TIMEOUT, BLOCK_INTERACTION
  spam: [1, 2], // Anti Spam: supports BLOCK_MESSAGE, SEND_ALERT only
  keyword_preset: [1, 2], // Bad Words Filter: supports BLOCK_MESSAGE, SEND_ALERT only
  mention_spam: [1, 2, 3, 4], // Mention Spam: supports BLOCK_MESSAGE, SEND_ALERT, TIMEOUT, BLOCK_INTERACTION
};

/**
 * Get available punishments for a rule trigger type
 * Our custom punishments are mapped to Discord actions:
 * - warn → BLOCK_MESSAGE (action 1, available for all rules)
 * - timeout → TIMEOUT (action 3, only for KEYWORD and MENTION_SPAM)
 */
export function getAvailablePunishments(triggerType: string): AutomodPunishment[] {
  const supportedActions = TRIGGER_SUPPORTED_ACTIONS[triggerType] || [1, 2];

  const available: AutomodPunishment[] = [];

  // Always include warn (BLOCK_MESSAGE) if action 1 is supported
  if (supportedActions.includes(1)) {
    available.push('warn');
  }

  // Include timeout only if action 3 is supported (KEYWORD and MENTION_SPAM)
  if (supportedActions.includes(3)) {
    available.push('timeout');
  }

  return available;
}

/**
 * Get the Discord action type for a punishment
 */
export function getPunishmentActionType(punishment: AutomodPunishment): number {
  return PUNISHMENT_TO_DISCORD_ACTION[punishment];
}

/**
 * Check if a trigger type supports a specific punishment
 */
export function triggerSupportsPunishment(
  triggerType: string,
  punishment: AutomodPunishment,
): boolean {
  const action = PUNISHMENT_TO_DISCORD_ACTION[punishment];
  const supportedActions = TRIGGER_SUPPORTED_ACTIONS[triggerType] || [1, 2];
  return supportedActions.includes(action);
}
