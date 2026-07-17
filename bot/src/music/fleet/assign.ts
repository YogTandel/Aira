import { isManagerBot } from '@/config/botRole';
import {
  getFleetState,
  isWorkerBusyElsewhere,
  tryClaimWorker,
} from '@/music/fleet/state';
import type { FleetPlayResult, WorkerId } from '@/music/fleet/types';
import { getGuildPresentPlayers } from '@/music/fleet/guildWorkers';
import { getPlayer } from '@/music/utils';

export type AssignResult =
  | { ok: true; workerId: WorkerId; alreadyAssigned: boolean }
  | { ok: false; reason: 'no_workers' | 'all_busy' };

async function resolvePresentWorkers(_guildId: string, guild?: any): Promise<WorkerId[]> {
  if (guild) return getGuildPresentPlayers(guild);
  return [];
}

function isAssignableFleetSlot(slot: {
  status: string;
  trackTitle: string | null;
  voiceChannelId: string | null;
}) {
  if (slot.status === 'idle') return true;
  return !slot.trackTitle && !slot.voiceChannelId;
}

/** Prefer workers (1+) over manager (0) so one server doesn't monopolize Main Aira. */
function sortCandidates<T extends { workerId: WorkerId }>(slots: T[]) {
  return [...slots].sort((a, b) => {
    if (a.workerId === '0' && b.workerId !== '0') return 1;
    if (b.workerId === '0' && a.workerId !== '0') return -1;
    return Number(a.workerId) - Number(b.workerId);
  });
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
    const claimed = await tryClaimWorker(existing.workerId, guildId, voiceChannelId);
    if (claimed) {
      return { ok: true, workerId: existing.workerId, alreadyAssigned: true };
    }
  }

  const candidates = sortCandidates(
    state.slots.filter(
      (s) => isAssignableFleetSlot(s) && s.botUserId && present.has(s.workerId),
    ),
  );

  for (const slot of candidates) {
    if (await isWorkerBusyElsewhere(slot.workerId, guildId)) continue;

    const claimed = await tryClaimWorker(slot.workerId, guildId, voiceChannelId);
    if (!claimed) continue;

    return { ok: true, workerId: slot.workerId, alreadyAssigned: false };
  }

  const anyPresent = presentWorkers.length > 0;
  return { ok: false, reason: anyPresent ? 'all_busy' : 'no_workers' };
}

export async function getWorkerForVoice(guildId: string, voiceChannelId: string) {
  const state = await getFleetState(guildId);
  return state.slots.find((s) => s.voiceChannelId === voiceChannelId && s.status !== 'idle') ?? null;
}

/** Resolve which fleet player is active in a voice channel (Redis + local manager player). */
export async function resolveFleetWorkerForVoice(
  client: any,
  guildId: string,
  voiceChannelId: string,
): Promise<WorkerId | null> {
  const fromRedis = await getWorkerForVoice(guildId, voiceChannelId);
  if (fromRedis) return fromRedis.workerId;

  if (isManagerBot()) {
    const player = getPlayer(client, guildId);
    if (
      player?.connected &&
      player.voiceChannel === voiceChannelId &&
      player.current &&
      (player.playing || player.paused)
    ) {
      return '0';
    }
  }

  return null;
}

export async function getWorkerForMember(
  guildId: string,
  voiceChannelId: string | null | undefined,
  client?: any,
) {
  if (!voiceChannelId) return null;

  const fromRedis = await getWorkerForVoice(guildId, voiceChannelId);
  if (fromRedis) return fromRedis;

  if (client && isManagerBot()) {
    const workerId = await resolveFleetWorkerForVoice(client, guildId, voiceChannelId);
    if (workerId === '0') {
      const player = getPlayer(client, guildId);
      if (player?.current && (player.playing || player.paused)) {
        const { buildFleetSlotFromPlayer } = await import('@/music/fleet/workerState');
        return buildFleetSlotFromPlayer('0', guildId, client, player);
      }
    }
  }

  return null;
}

export function assignErrorText(
  reason: AssignResult extends { ok: false } ? AssignResult['reason'] : never,
  presentCount = 0,
) {
  if (reason === 'all_busy') {
    if (presentCount <= 1) {
      return 'Main Aira is already playing in another server or voice channel. Try again when it’s free.';
    }
    return `All ${presentCount} players are busy (including other servers). Try again when a slot is free.`;
  }
  return 'No music player is available in this server. Join a voice channel and try again.';
}

export function toPlayResultFailure(
  reason: FleetPlayResult extends { ok: false } ? FleetPlayResult['reason'] : never,
) {
  return { ok: false as const, reason };
}
