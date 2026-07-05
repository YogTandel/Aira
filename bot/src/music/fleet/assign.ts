import { getFleetState, getFleetSlot } from '@/music/fleet/state';
import type { FleetPlayResult, WorkerId } from '@/music/fleet/types';
import { WORKER_IDS } from '@/music/fleet/types';

export type AssignResult =
  | { ok: true; workerId: WorkerId; alreadyAssigned: boolean }
  | { ok: false; reason: 'no_workers' | 'all_busy' };

export async function assignWorker(guildId: string, voiceChannelId: string): Promise<AssignResult> {
  const state = await getFleetState(guildId);

  const existing = state.slots.find(
    (s) => s.voiceChannelId === voiceChannelId && s.status !== 'idle',
  );
  if (existing) {
    return { ok: true, workerId: existing.workerId, alreadyAssigned: true };
  }

  const idle = state.slots.find((s) => s.status === 'idle' && s.botUserId);
  if (!idle) {
    const anyConfigured = WORKER_IDS.some((id) => getFleetSlot(state, id)?.botUserId);
    return { ok: false, reason: anyConfigured ? 'all_busy' : 'no_workers' };
  }

  return { ok: true, workerId: idle.workerId, alreadyAssigned: false };
}

export async function getWorkerForVoice(guildId: string, voiceChannelId: string) {
  const state = await getFleetState(guildId);
  return state.slots.find((s) => s.voiceChannelId === voiceChannelId && s.status !== 'idle') ?? null;
}

export async function getWorkerForMember(guildId: string, voiceChannelId: string | null | undefined) {
  if (!voiceChannelId) return null;
  return getWorkerForVoice(guildId, voiceChannelId);
}

export function assignErrorText(reason: AssignResult extends { ok: false } ? AssignResult['reason'] : never) {
  if (reason === 'all_busy') return 'All players are busy (3/3). Try again when a slot is free.';
  return 'Music fleet is not configured. Add worker bots to this server.';
}

export function toPlayResultFailure(reason: FleetPlayResult extends { ok: false } ? FleetPlayResult['reason'] : never) {
  return { ok: false as const, reason };
}
