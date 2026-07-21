import type { Collection, Guild, Invite } from 'discord.js';

export type InviteCacheEntry = {
  uses: number;
  inviterId: string | null;
};

const cache = new Map<string, Map<string, InviteCacheEntry>>();

export function getGuildInviteCache(guildId: string): Map<string, InviteCacheEntry> | undefined {
  return cache.get(guildId);
}

export function setGuildInviteCache(guildId: string, invites: Collection<string, Invite>) {
  const map = new Map<string, InviteCacheEntry>();
  for (const invite of invites.values()) {
    map.set(invite.code, {
      uses: invite.uses ?? 0,
      inviterId: invite.inviterId,
    });
  }
  cache.set(guildId, map);
}

export function updateInviteCacheEntry(guildId: string, invite: Invite) {
  let map = cache.get(guildId);
  if (!map) {
    map = new Map();
    cache.set(guildId, map);
  }

  map.set(invite.code, {
    uses: invite.uses ?? 0,
    inviterId: invite.inviterId,
  });
}

export function removeInviteCacheEntry(guildId: string, code: string) {
  cache.get(guildId)?.delete(code);
}

export function clearGuildInviteCache(guildId: string) {
  cache.delete(guildId);
}

export async function fetchAndCacheGuildInvites(guild: Guild) {
  try {
    const invites = await guild.invites.fetch();
    setGuildInviteCache(guild.id, invites);
    return invites;
  } catch {
    return null;
  }
}

export async function resolveUsedInvite(
  guild: Guild,
): Promise<{ code: string; inviterId: string | null } | null> {
  const oldCache = getGuildInviteCache(guild.id);
  const invites = await guild.invites.fetch().catch(() => null);
  if (!invites) return null;

  for (const invite of invites.values()) {
    const prev = oldCache?.get(invite.code);
    const uses = invite.uses ?? 0;
    if (uses > (prev?.uses ?? 0)) {
      setGuildInviteCache(guild.id, invites);
      return { code: invite.code, inviterId: invite.inviterId };
    }
  }

  setGuildInviteCache(guild.id, invites);
  return null;
}
