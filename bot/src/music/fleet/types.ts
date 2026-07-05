export type WorkerId = '1' | '2' | '3';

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
  | { ok: true; title?: string; count?: number; type: 'track' | 'playlist'; workerId: WorkerId }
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
