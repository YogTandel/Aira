import type { FleetSlot, WorkerId } from '@/music/fleet/types';

export type FleetCommand =
  | {
      type: 'PLAY';
      guildId: string;
      voiceChannelId: string;
      textChannelId: string;
      query: string;
      requesterId: string;
      requestId: string;
    }
  | {
      type: 'CONTROL';
      guildId: string;
      action: string;
      requestId: string;
      userId?: string;
      extra?: Record<string, unknown>;
    }
  | {
      type: 'DISCONNECT';
      guildId: string;
      requestId: string;
    }
  | {
      type: 'SYNC_STATE';
      guildId: string;
    };

export type FleetEvent =
  | {
      type: 'WORKER_STATE';
      guildId: string;
      slot: FleetSlot;
    }
  | {
      type: 'COMMAND_RESULT';
      guildId: string;
      requestId: string;
      workerId: WorkerId;
      ok: boolean;
      error?: string;
      reason?: string;
      title?: string;
      count?: number;
      resultType?: 'track' | 'playlist';
      queued?: boolean;
      uri?: string;
      artworkUrl?: string;
      durationMs?: number;
      queuePosition?: number;
      message?: string;
      data?: unknown;
    }
  | {
      type: 'WORKER_READY';
      workerId: WorkerId;
      botUserId: string;
    }
  | {
      type: 'FLEET_BOT_GUILD';
      action: 'join' | 'leave';
      workerId: WorkerId;
      botUserId: string;
      botTag: string;
      guildId: string;
      guildName: string;
      memberCount: number;
      inviterId?: string;
      inviterTag?: string;
    };

export function fleetStateKey(guildId: string) {
  return `aira:fleet:state:${guildId}`;
}

/**
 * Per-server claim lock. A single bot token can be in one voice channel per
 * guild simultaneously, so the lock is scoped to (guild, worker): playback in
 * one server never blocks another. Within a guild it just guards against two
 * simultaneous plays claiming the same worker.
 */
export function fleetBusyKey(workerId: WorkerId, guildId: string) {
  return `aira:fleet:busy:${guildId}:${workerId}`;
}

export function fleetCmdChannel(workerId: WorkerId) {
  return `aira:fleet:cmd:${workerId}`;
}

export function fleetEvtChannel(guildId: string) {
  return `aira:fleet:evt:${guildId}`;
}

export function fleetEvtPattern() {
  return 'aira:fleet:evt:*';
}

export const FLEET_STATE_TTL_SEC = 120;
