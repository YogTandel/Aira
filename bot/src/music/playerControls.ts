import { getPlayerVolumePercent, setPlayerVolume } from '@/music/volume';

export type LoopMode = 'none' | 'track' | 'queue';

export type MusicFilterId =
  | 'none'
  | 'bassboost'
  | 'nightcore'
  | 'vaporwave'
  | '8d'
  | 'karaoke'
  | 'slowmode';

export type MusicPlayerControlState = {
  paused: boolean;
  volume: number;
  loop: LoopMode;
  isAutoplay: boolean;
  activeFilter: MusicFilterId | null;
};

const LOOP_CYCLE: LoopMode[] = ['none', 'track', 'queue'];

const FILTER_LABELS: Record<MusicFilterId, string> = {
  none: 'No filter',
  bassboost: 'Bassboost',
  nightcore: 'Nightcore',
  vaporwave: 'Vaporwave',
  '8d': '8D Audio',
  karaoke: 'Karaoke',
  slowmode: 'Slowmode',
};

export function getFilterLabel(id: MusicFilterId | null) {
  if (!id || id === 'none') return FILTER_LABELS.none;
  return FILTER_LABELS[id] ?? id;
}

export function getLoopLabel(loop: LoopMode) {
  if (loop === 'track') return 'Track';
  if (loop === 'queue') return 'Queue';
  return 'Off';
}

export function normalizeLoopMode(loop: unknown): LoopMode {
  if (loop === 'track' || loop === 'queue') return loop;
  return 'none';
}

export function getPlayerControlState(player: any): MusicPlayerControlState {
  return {
    paused: Boolean(player?.paused),
    volume: getPlayerVolumePercent(player),
    loop: normalizeLoopMode(player?.loop),
    isAutoplay: Boolean(player?.isAutoplay),
    activeFilter: (player?.activeFilter ?? null) as MusicFilterId | null,
  };
}

export function cycleLoop(player: any): LoopMode {
  const current = normalizeLoopMode(player?.loop);
  const index = LOOP_CYCLE.indexOf(current);
  const next = index < 0 ? 'track' : LOOP_CYCLE[(index + 1) % LOOP_CYCLE.length];
  player.setLoop(next);
  return normalizeLoopMode(player?.loop ?? next);
}

export function toggleAutoplay(player: any) {
  player.isAutoplay = !player.isAutoplay;
  return player.isAutoplay;
}

export function adjustVolume(player: any, delta: number) {
  return setPlayerVolume(player, getPlayerVolumePercent(player) + delta);
}

function applyFilterEffect(player: any, filterId: MusicFilterId) {
  switch (filterId) {
    case 'bassboost':
      player.filters.setBassboost(true, { value: 2 });
      break;
    case 'nightcore':
      player.filters.setNightcore(true);
      break;
    case 'vaporwave':
      player.filters.setVaporwave(true);
      break;
    case '8d':
      player.filters.set8D(true);
      break;
    case 'karaoke':
      player.filters.setKaraoke(true);
      break;
    case 'slowmode':
      player.filters.setSlowmode(true);
      break;
    default:
      break;
  }
}

async function flushPlayerFilters(player: any) {
  if (typeof player?.filters?.updateFilters === 'function') {
    await player.filters.updateFilters();
  }
}

/** Reset Lavalink filters + volume so every track starts with consistent audio. */
export async function syncPlayerAudioState(player: any) {
  if (!player) return;

  const savedVolume = getPlayerVolumePercent(player);
  const active = (player.activeFilter ?? null) as MusicFilterId | null;

  if (player.filters?.clearFilters) {
    await player.filters.clearFilters();
  }

  if (active && active !== 'none') {
    applyFilterEffect(player, active);
    player.activeFilter = active;
    await flushPlayerFilters(player);
  } else {
    player.activeFilter = null;
  }

  setPlayerVolume(player, savedVolume);
}

export async function applyMusicFilter(player: any, filterId: MusicFilterId) {
  if (!player?.filters) return filterId;

  const savedVolume = getPlayerVolumePercent(player);
  await player.filters.clearFilters();

  if (filterId === 'none') {
    player.activeFilter = null;
    setPlayerVolume(player, savedVolume);
    return filterId;
  }

  applyFilterEffect(player, filterId);
  player.activeFilter = filterId;
  await flushPlayerFilters(player);
  setPlayerVolume(player, savedVolume);
  return filterId;
}
