import { env } from '@/config/env';
import type { WorkerId } from '@/music/fleet/types';
import { FLEET_PLAYER_IDS, WORKER_IDS } from '@/music/fleet/types';

export function playerBotId(playerId: WorkerId): string {
  if (playerId === '0') return env.CLIENT_ID;
  const index = Number(playerId) - 1;
  return env.FLEET_WORKER_IDS[index] ?? '';
}

/** @deprecated use playerBotId */
export function workerBotId(workerId: WorkerId): string {
  return playerBotId(workerId);
}

export function isPlayerConfigured(playerId: WorkerId): boolean {
  if (playerId === '0') return Boolean(env.CLIENT_ID);
  return Boolean(playerBotId(playerId));
}

export function getConfiguredPlayerIds(): WorkerId[] {
  return FLEET_PLAYER_IDS.filter((id) => isPlayerConfigured(id));
}

function isMainBotInGuild(guild: any): boolean {
  const mainId = playerBotId('0');
  if (!mainId) return false;
  if (guild.members.me?.id === mainId) return true;
  return guild.members.cache.has(mainId);
}

function isWorkerBotInGuild(guild: any, workerId: WorkerId): boolean {
  const botId = playerBotId(workerId);
  if (!botId) return false;
  return guild.members.cache.has(botId);
}

export function getGuildPresentPlayersSync(guild: any): WorkerId[] {
  const present = new Set<WorkerId>();

  if (isMainBotInGuild(guild)) {
    present.add('0');
  }

  for (const id of WORKER_IDS) {
    if (!isPlayerConfigured(id)) continue;
    if (isWorkerBotInGuild(guild, id)) {
      present.add(id);
    }
  }

  return FLEET_PLAYER_IDS.filter((id) => present.has(id));
}

export async function getGuildPresentPlayers(guild: any): Promise<WorkerId[]> {
  const present = new Set<WorkerId>();

  if (isMainBotInGuild(guild)) {
    present.add('0');
  }

  for (const id of WORKER_IDS) {
    if (!isPlayerConfigured(id)) continue;

    const botId = playerBotId(id);
    if (!botId) continue;

    if (guild.members.cache.has(botId)) {
      present.add(id);
      continue;
    }

    const member = await guild.members.fetch(botId).catch(() => null);
    if (member) present.add(id);
  }

  return FLEET_PLAYER_IDS.filter((id) => present.has(id));
}

/** @deprecated use getGuildPresentPlayers */
export const getGuildPresentWorkers = getGuildPresentPlayers;
export const getGuildPresentWorkersSync = getGuildPresentPlayersSync;
export const getConfiguredWorkerIds = getConfiguredPlayerIds;

export function playerLabel(playerId: WorkerId) {
  if (playerId === '0') return 'Main Aira';
  return `Player ${playerId}`;
}

/** @deprecated use playerLabel */
export function workerLabel(playerId: WorkerId) {
  return playerLabel(playerId);
}

export function getPresentFleetWorkers(present: WorkerId[]) {
  return present.filter((id) => id !== '0');
}

export function hasFleetWorkerInGuild(present: WorkerId[]) {
  return getPresentFleetWorkers(present).length > 0;
}

export function buildFleetPresenceNote(present: WorkerId[]) {
  const labels = present.map(playerLabel);
  const extraWorkers = present.filter((id) => id !== '0');

  if (!present.includes('0')) {
    return 'Main Aira could not be verified in this server.';
  }

  if (!extraWorkers.length) {
    return 'Main Aira is ready. Invite Player 1–2 anytime for extra slots.';
  }

  return `${labels.join(', ')} available in this server.`;
}
