export const HONEYPOT_ACCENT = 0xd88a3d;

export const CUSTOM_IDS = {
  trapChannel: 'honeypot_trap_channel',
  logChannel: 'honeypot_log_channel',
  action: 'honeypot_action',
  toggle: 'honeypot_toggle',
  preview: 'honeypot_preview',
} as const;

export type HoneypotAction = 'kick' | 'ban' | 'none';

export const DEFAULT_TRAP_CHANNEL_NAME = '🍯・general-chat';

export const TRAP_WARNING_TITLE = 'DO NOT SEND MESSAGES IN THIS CHANNEL';
export const TRAP_WARNING_DESCRIPTION = [
  'This channel is used to catch spam bots and raiders.',
  "Any message sent here **WILL** trigger this server's automated protection.",
].join('\n');

export function actionLabel(action: HoneypotAction): string {
  if (action === 'kick') return 'Kick';
  if (action === 'ban') return 'Ban';
  return 'Cleanup only';
}
