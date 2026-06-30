export type MemberStats = {
  total: number;
  humans: number;
  bots: number;
  online: number;
  idle: number;
  dnd: number;
  offline: number;
  boosters: number;
  channels: number;
  roles: number;
  partial: boolean;
};

/**
 * Accurate human/bot split via REST (guild.members.list).
 * Unlike members.fetch(), this does not require Guild Members intent.
 */
async function countHumansAndBots(guild: any) {
  let bots = 0;
  let humans = 0;
  let after: string | undefined;

  while (true) {
    const batch = await guild.members.list({ limit: 1000, after, cache: false });
    if (batch.size === 0) break;

    for (const member of batch.values()) {
      if (member.user?.bot) bots++;
      else humans++;
    }

    if (batch.size < 1000) break;
    after = batch.last()?.id;
  }

  return { bots, humans };
}

function countPresenceFromCache(guild: any) {
  let online = 0;
  let idle = 0;
  let dnd = 0;
  let offline = 0;

  for (const member of guild.members.cache.values()) {
    switch (member.presence?.status) {
      case 'online':
        online++;
        break;
      case 'idle':
        idle++;
        break;
      case 'dnd':
        dnd++;
        break;
      default:
        offline++;
        break;
    }
  }

  return { online, idle, dnd, offline, fromCache: guild.members.cache.size > 0 };
}

export async function getMemberStats(guild: any): Promise<MemberStats> {
  const fresh = await guild.fetch().catch(() => guild);

  const boosters = fresh.premiumSubscriptionCount ?? 0;
  const channels = guild.channels.cache.size;
  const roles = guild.roles.cache.size;

  const { bots, humans } = await countHumansAndBots(guild);
  const total = fresh.memberCount ?? bots + humans;

  const presence = countPresenceFromCache(guild);
  const approxOnline = fresh.approximatePresenceCount;

  let online = presence.online;
  let idle = presence.idle;
  let dnd = presence.dnd;
  let offline = presence.offline;
  let partial = false;

  if (!presence.fromCache || presence.online + presence.idle + presence.dnd + presence.offline < 3) {
    if (typeof approxOnline === 'number') {
      online = approxOnline;
      idle = 0;
      dnd = 0;
      offline = Math.max(0, total - online);
      partial = true;
    }
  }

  return {
    total,
    humans,
    bots,
    online,
    idle,
    dnd,
    offline,
    boosters,
    channels,
    roles,
    partial,
  };
}

function pct(part: number, total: number) {
  if (total <= 0) return '0%';
  return `${((part / total) * 100).toFixed(1)}%`;
}

export function formatMemberStats(stats: MemberStats) {
  return {
    humanPct: pct(stats.humans, stats.total),
    botPct: pct(stats.bots, stats.total),
    onlinePct: pct(stats.online, stats.total),
  };
}

/** True when we should defer the reply while paginating members */
export function shouldDeferMemberCount(guild: any) {
  return (guild.memberCount ?? 0) > 1_000;
}
