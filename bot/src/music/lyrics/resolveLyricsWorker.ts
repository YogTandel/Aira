import { isManagerBot } from '@/config/botRole';
import { getFleetState } from '@/music/fleet/state';
import { resolveFleetWorkerForVoice } from '@/music/fleet/assign';
import { getSlotPositionMs } from '@/music/playerPosition';
import { buildFleetSlotFromPlayer } from '@/music/fleet/workerState';
import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { getSlotForWorker } from '@/music/fleet/router';
import { getPlayer } from '@/music/utils';

export async function resolveLyricsWorkerId(
  client: any,
  guildId: string,
  member: any,
  preferredWorkerId?: WorkerId | null,
): Promise<WorkerId> {
  if (preferredWorkerId) return preferredWorkerId;

  const voiceId = member?.voice?.channelId;
  if (voiceId) {
    const workerId = await resolveFleetWorkerForVoice(client, guildId, voiceId);
    if (workerId) return workerId;
  }

  if (isManagerBot()) {
    const player = getPlayer(client, guildId);
    if (player?.current && (player.playing || player.paused)) {
      return '0';
    }
  }

  const state = await getFleetState(guildId);
  const active = state.slots.find(
    (slot) => slot.trackTitle && (slot.status === 'playing' || slot.status === 'paused'),
  );
  return active?.workerId ?? '0';
}

export async function getLyricsSlot(
  client: any,
  guildId: string,
  workerId: WorkerId,
): Promise<FleetSlot | null> {
  if (workerId === '0' && isManagerBot()) {
    const player = getPlayer(client, guildId);
    if (player?.current && (player.playing || player.paused)) {
      return buildFleetSlotFromPlayer('0', guildId, client, player);
    }
  }

  const slot = await getSlotForWorker(guildId, workerId);
  if (!slot?.trackTitle) return null;

  return {
    ...slot,
    positionMs: getSlotPositionMs(slot),
  };
}
