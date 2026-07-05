import type { WorkerId } from '@/music/fleet/types';

const selectedWorkerByGuild = new Map<string, WorkerId>();

export function getFleetPanelSelection(guildId: string): WorkerId | undefined {
  return selectedWorkerByGuild.get(guildId);
}

export function setFleetPanelSelection(guildId: string, workerId: WorkerId) {
  selectedWorkerByGuild.set(guildId, workerId);
}

export function clearFleetPanelSelection(guildId: string) {
  selectedWorkerByGuild.delete(guildId);
}
