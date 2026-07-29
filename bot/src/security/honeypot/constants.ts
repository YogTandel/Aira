export const HONEYPOT_ACCENT = 0xffd700;

/** Official honeypot thumbnail (RiskyMH / honeypot.riskymh.dev). */
export const HONEYPOT_THUMBNAIL = 'https://honeypot.riskymh.dev/honeypot.png';

export const CUSTOM_IDS = {
  trapChannel: 'honeypot_trap_channel',
  logChannel: 'honeypot_log_channel',
  action: 'honeypot_action',
  toggle: 'honeypot_toggle',
  preview: 'honeypot_preview',
  moderatedCount: 'honeypot_moderated_count',
  unbanPrefix: 'honeypot_unban:',
} as const;

/**
 * Softban = ban + unban (purges recent messages via Discord's delete_message_seconds).
 * Matches the standalone honeypot bot at honeypot.riskymh.dev.
 */
export type HoneypotAction = 'softban' | 'ban' | 'disabled';

export const DEFAULT_TRAP_CHANNEL_NAME = 'honeypot';

export function actionLabel(action: HoneypotAction): string {
  if (action === 'softban') return 'Softban';
  if (action === 'ban') return 'Ban';
  return 'Disabled (track only)';
}

export function actionText(action: HoneypotAction): string {
  if (action === 'ban') return 'an immediate ban';
  if (action === 'softban') return 'a softban';
  return 'no action (honeypot is disabled)';
}

export function pastTenseAction(action: HoneypotAction): string {
  if (action === 'ban') return 'banned';
  if (action === 'softban') return 'kicked';
  return 'flagged';
}

export function countButtonLabel(action: HoneypotAction, count: number): string {
  const noun = action === 'ban' ? 'Bans' : action === 'softban' ? 'Kicks' : 'Triggers';
  return `${noun}: ${count.toLocaleString()}`;
}

/** Map legacy Aira actions onto the new softban/ban/disabled model. */
export function normalizeHoneypotAction(raw: string | null | undefined): HoneypotAction {
  if (raw === 'ban') return 'ban';
  if (raw === 'disabled' || raw === 'none') return 'disabled';
  // kick (legacy) and softban both become softban
  return 'softban';
}

export function isHoneypotUnbanId(customId: string) {
  return customId.startsWith(CUSTOM_IDS.unbanPrefix);
}

export function parseHoneypotUnbanUserId(customId: string) {
  if (!isHoneypotUnbanId(customId)) return null;
  return customId.slice(CUSTOM_IDS.unbanPrefix.length) || null;
}
