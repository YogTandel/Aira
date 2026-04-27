const cooldowns = new Map<string, number>();

const COOLDOWN_TIME = 10 * 1000; // 10 sec

export function checkCooldown(userId: string) {
  const now = Date.now();
  const last = cooldowns.get(userId);

  if (!last) {
    cooldowns.set(userId, now);
    return { allowed: true, remaining: 0 };
  }

  const diff = now - last;

  if (diff < COOLDOWN_TIME) {
    return {
      allowed: false,
      remaining: (COOLDOWN_TIME - diff) / 1000,
    };
  }

  cooldowns.set(userId, now);
  return { allowed: true, remaining: 0 };
}
