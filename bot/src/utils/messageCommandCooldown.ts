import { isBotDeveloper } from '@/commands/customize/utils/isBotDeveloper';

const cooldowns = new Map<string, number>();

/** Global gap between allowlisted message commands (music / select). */
export const MESSAGE_COMMAND_COOLDOWN_MS = 3_000;

export type CooldownCheck = {
  allowed: boolean;
  remaining: number;
};

/**
 * Per-user 3s cooldown for mention/prefix music (+ select) commands.
 * Bot developers (`DEVS_IDS`) are never rate-limited.
 */
export function checkMessageCommandCooldown(userId: string): CooldownCheck {
  if (isBotDeveloper(userId)) {
    return { allowed: true, remaining: 0 };
  }

  const now = Date.now();
  const last = cooldowns.get(userId);

  if (last != null && now - last < MESSAGE_COMMAND_COOLDOWN_MS) {
    return {
      allowed: false,
      remaining: (MESSAGE_COMMAND_COOLDOWN_MS - (now - last)) / 1000,
    };
  }

  cooldowns.set(userId, now);
  return { allowed: true, remaining: 0 };
}
