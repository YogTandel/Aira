import { getUserRank, saveUserRank } from '@/rank/db';

export function checkXpCooldown(lastIso: string | null, cooldownMs: number): boolean {
  if (!lastIso) return true;
  const last = new Date(lastIso).getTime();
  if (Number.isNaN(last)) return true;
  return Date.now() - last >= cooldownMs;
}

const XP_MIN = 35;
const XP_MAX = 37;

export type GrantXpResult =
  | { granted: false }
  | { granted: true; leveledUp: false; xpGained: number }
  | { granted: true; leveledUp: true; xpGained: number; newLevel: number };

export async function grantXp(
  guildId: string,
  userId: string,
  cooldownMs: number,
): Promise<GrantXpResult> {
  const row = await getUserRank(guildId, userId);

  if (!checkXpCooldown(row.lastXpAt, cooldownMs)) {
    return { granted: false };
  }

  const xpGained = XP_MIN + Math.floor(Math.random() * (XP_MAX - XP_MIN + 1));
  let xp = row.xp + xpGained;
  let level = row.level;
  let leveledUp = false;

  while (xp > level * 500) {
    xp -= level * 500;
    level += 1;
    leveledUp = true;
  }

  await saveUserRank(guildId, userId, {
    xp,
    xpTotal: row.xpTotal + xpGained,
    level,
    lastXpAt: new Date().toISOString(),
  });

  if (leveledUp) {
    return { granted: true, leveledUp: true, xpGained, newLevel: level };
  }
  return { granted: true, leveledUp: false, xpGained };
}
