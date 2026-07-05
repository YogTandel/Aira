import { env } from '@/config/env';
import type { WorkerId } from '@/music/fleet/types';
import { FLEET_PLAYER_IDS } from '@/music/fleet/types';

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

export function getGuildPresentPlayersSync(guild: any): WorkerId[] {
  return getConfiguredPlayerIds().filter((id) => {
    const botId = playerBotId(id);
    return botId && guild.members.cache.has(botId);
  });
}

export async function getGuildPresentPlayers(guild: any): Promise<WorkerId[]> {
  const present: WorkerId[] = [];

  for (const id of getConfiguredPlayerIds()) {
    const botId = playerBotId(id);
    if (!botId) continue;

    const member =
      guild.members.cache.get(botId) ?? (await guild.members.fetch(botId).catch(() => null));
    if (member) present.push(id);
  }

  return present;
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
