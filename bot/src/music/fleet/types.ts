export type WorkerId = '0' | '1' | '2' | '3';

/** Main Aira (0) + active workers. Worker 3 kept in the type for reopen later. */
export const FLEET_PLAYER_IDS: WorkerId[] = ['0', '1', '2'];

/** Active worker bots only (worker 3 disabled for now). */
export const WORKER_IDS: WorkerId[] = ['1', '2'];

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
  /** Display name of who queued the current track (optional). */
  trackRequester: string | null;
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
      uri?: string;
      artworkUrl?: string;
      durationMs?: number;
      queuePosition?: number;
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
