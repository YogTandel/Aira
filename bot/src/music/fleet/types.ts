export type WorkerId = '0' | '1' | '2' | '3';

/** Main Aira (0) + worker bots (1–3) = 4 music players. */
export const FLEET_PLAYER_IDS: WorkerId[] = ['0', '1', '2', '3'];

/** Worker-only ids (no main bot). */
export const WORKER_IDS: WorkerId[] = ['1', '2', '3'];

export type FleetSlotStatus = 'idle' | 'connecting' | 'playing' | 'paused';

export type FleetSlot = {
  workerId: WorkerId;
  botUserId: string;
  status: FleetSlotStatus;
  voiceChannelId: string | null;
  voiceChannelName: string | null;
  trackTitle: string | null;
  trackAuthor: string | null;
  trackAlbum: string | null;
  trackArtUrl: string | null;
  positionMs: number;
  durationMs: number;
  memberCount: number;
  paused: boolean;
  loop: string;
  volume: number;
  updatedAt: number;
};

export type FleetState = {
  slots: FleetSlot[];
};

export type FleetPlayResult =
  | {
      ok: true;
      title?: string;
      count?: number;
      type: 'track' | 'playlist';
      workerId: WorkerId;
      queued?: boolean;
    }
  | {
      ok: false;
      reason:
        | 'no_voice'
        | 'no_workers'
        | 'all_busy'
        | 'empty'
        | 'spotify_api'
        | 'error'
        | 'play_failed'
        | 'music_booting'
        | 'timeout';
    };
