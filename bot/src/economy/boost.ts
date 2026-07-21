import type { GuildMember } from 'discord.js';

import { listShopRoles } from '@/economy/db';

/**
 * Highest money multiplier among shop roles the member currently holds.
 * Ported from ihrz's `getMemberBoost` — defaults to 1x when no boosted role is held.
 */
export async function getMemberBoost(member: GuildMember): Promise<number> {
  const shopRoles = await listShopRoles(member.guild.id);
  if (!shopRoles.length) return 1;

  const boosts = shopRoles
    .filter((row) => member.roles.cache.has(row.roleId))
    .map((row) => row.boost);

  if (!boosts.length) return 1;

  return Math.max(...boosts, 1);
}
