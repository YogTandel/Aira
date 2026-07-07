import type { WorkerId } from '@/music/fleet/types';

export type FleetPanelMessageIds = Partial<Record<WorkerId, string>>;

export function parseFleetPanelMessageIds(raw: string | null | undefined): FleetPanelMessageIds {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as FleetPanelMessageIds;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function serializeFleetPanelMessageIds(ids: FleetPanelMessageIds): string | null {
  const entries = Object.entries(ids).filter(([, id]) => Boolean(id));
  if (!entries.length) return null;
  return JSON.stringify(Object.fromEntries(entries));
}
