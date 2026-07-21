import type { GuildMember } from 'discord.js';

import type { GiveawayRow } from '@/giveaway/db';
import { getEffectiveInviteCount } from '@/invites/db';

export async function meetsRequirement(
  member: GuildMember,
  gw: GiveawayRow,
): Promise<{ ok: boolean; reason?: string }> {
  const type = gw.requirementType ?? 'none';
  const value = gw.requirementValue;

  if (type === 'none') return { ok: true };

  if (type === 'invites') {
    const needed = parseInt(value ?? '0', 10);
    const count = await getEffectiveInviteCount(member.guild.id, member.id);
    if (count >= needed) return { ok: true };
    return { ok: false, reason: `You need at least **${needed}** invites (you have **${count}**).` };
  }

  if (type === 'roles') {
    if (value && member.roles.cache.has(value)) return { ok: true };
    return { ok: false, reason: `You need the required role to enter.` };
  }

  return { ok: true };
}

export function pickWinners(entries: string[], count: number): string[] {
  const pool = [...entries];
  const winners: string[] = [];

  while (winners.length < count && pool.length) {
    const idx = Math.floor(Math.random() * pool.length);
    winners.push(pool.splice(idx, 1)[0]!);
  }

  return winners;
}
