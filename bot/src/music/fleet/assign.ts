import { getFleetState } from '@/music/fleet/state';
import type { FleetPlayResult, WorkerId } from '@/music/fleet/types';
import { getConfiguredPlayerIds, getGuildPresentPlayers } from '@/music/fleet/guildWorkers';

export type AssignResult =
  | { ok: true; workerId: WorkerId; alreadyAssigned: boolean }
  | { ok: false; reason: 'no_workers' | 'all_busy' };

async function resolvePresentWorkers(_guildId: string, guild?: any): Promise<WorkerId[]> {
  if (guild) return getGuildPresentPlayers(guild);
  return [];
}

export async function assignWorker(
  guildId: string,
  voiceChannelId: string,
  guild?: any,
): Promise<AssignResult> {
  const state = await getFleetState(guildId);
  const presentWorkers = await resolvePresentWorkers(guildId, guild);
  const present = new Set(presentWorkers);

  const existing = state.slots.find(
    (s) =>
      present.has(s.workerId) &&
      s.voiceChannelId === voiceChannelId &&
      s.status !== 'idle',
  );
  if (existing) {
    return { ok: true, workerId: existing.workerId, alreadyAssigned: true };
  }

  const idle = state.slots.find(
    (s) => s.status === 'idle' && s.botUserId && present.has(s.workerId),
  );
  if (!idle) {
    const anyPresent = presentWorkers.length > 0;
    return { ok: false, reason: anyPresent ? 'all_busy' : 'no_workers' };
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

export function assignErrorText(
  reason: AssignResult extends { ok: false } ? AssignResult['reason'] : never,
  presentCount = 0,
) {
  if (reason === 'all_busy') {
    if (presentCount <= 1) {
      return 'Main Aira is already playing in another voice channel.';
    }
    return `All ${presentCount} players in this server are busy. Try again when a slot is free.`;
  }
  return 'No music player is available in this server. Join a voice channel and try again.';
}

export function toPlayResultFailure(reason: FleetPlayResult extends { ok: false } ? FleetPlayResult['reason'] : never) {
  return { ok: false as const, reason };
}
