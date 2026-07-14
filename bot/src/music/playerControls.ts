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

function normalizeDesiredFilter(filterId: MusicFilterId | null | undefined): MusicFilterId | null {
  if (!filterId || filterId === 'none') return null;
  return filterId;
}

/** True when Lavalink filter payload still has an effect that can change pitch/speed. */
function hasPendingFilterPayload(filters: any) {
  if (!filters) return false;
  return Boolean(
    filters.timescale ||
      (Array.isArray(filters.equalizer) && filters.equalizer.length > 0) ||
      filters.karaoke ||
      filters.tremolo ||
      filters.vibrato ||
      filters.rotation ||
      filters.distortion ||
      filters.channelMix ||
      filters.lowPass ||
      filters.bassboost ||
      filters.slowmode ||
      filters.nightcore ||
      filters.vaporwave ||
      filters._8d,
  );
}

function clearFilterStateLocal(filters: any) {
  filters.volume = 1;
  filters.equalizer = [];
  filters.karaoke = null;
  filters.timescale = null;
  filters.tremolo = null;
  filters.vibrato = null;
  filters.rotation = null;
  filters.distortion = null;
  filters.channelMix = null;
  filters.lowPass = null;
  filters.bassboost = null;
  filters.slowmode = null;
  filters.nightcore = null;
  filters.vaporwave = null;
  filters._8d = null;
}

/**
 * Apply filter state locally without calling updateFilters.
 * Riffy's setNightcore/setSlowmode each flush immediately — chaining them
 * with clearFilters causes brief speed/pitch flashes (lag then "go faster").
 */
function applyFilterEffectLocal(filters: any, filterId: MusicFilterId) {
  switch (filterId) {
    case 'bassboost': {
      const value = 2;
      filters.bassboost = value;
      const gain = (value - 1) * (1.25 / 9) - 0.25;
      filters.equalizer = Array.from({ length: 13 }, (_, band) => ({ band, gain }));
      break;
    }
    case 'nightcore':
      filters.nightcore = true;
      filters.vaporwave = false;
      filters.slowmode = null;
      filters.timescale = { speed: 1.0, pitch: 1.0, rate: 1.5 };
      break;
    case 'vaporwave':
      filters.vaporwave = true;
      filters.nightcore = false;
      filters.slowmode = null;
      filters.timescale = { speed: 1.0, pitch: 0.5, rate: 1.0 };
      break;
    case '8d':
      filters._8d = true;
      filters.rotation = { rotationHz: 0.2 };
      break;
    case 'karaoke':
      filters.karaoke = {
        level: 1.0,
        monoLevel: 1.0,
        filterBand: 220.0,
        filterWidth: 100.0,
      };
      break;
    case 'slowmode':
      filters.slowmode = true;
      filters.nightcore = null;
      filters.vaporwave = null;
      filters.timescale = { speed: 1.0, pitch: 1.0, rate: 0.8 };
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

/**
 * Explicitly pin speed/pitch to 1.0 on the node.
 * Soft sync can skip clearFilters while Lavalink still has a stuck timescale —
 * Discord then plays “a bit too fast” (not louder, faster).
 */
export async function ensureNativePlaybackRate(player: any) {
  const filters = player?.filters;
  if (!filters) return;

  const desired = normalizeDesiredFilter(player.activeFilter as MusicFilterId | null);
  // User-selected speed filters keep their timescale.
  if (desired === 'nightcore' || desired === 'vaporwave' || desired === 'slowmode') {
    return;
  }

  try {
    if (typeof filters.clearFilters === 'function') {
      await filters.clearFilters();
      clearFilterStateLocal(filters);
      // Re-apply non-speed filters if needed (bassboost / 8d / karaoke).
      if (desired) {
        applyFilterEffectLocal(filters, desired);
        await flushPlayerFilters(player);
      }
      player._syncedFilter = desired;
      return;
    }

    filters.timescale = { speed: 1.0, pitch: 1.0, rate: 1.0 };
    await flushPlayerFilters(player);
    filters.timescale = null;
    await flushPlayerFilters(player);
    player._syncedFilter = desired;
  } catch {
    // ignore filter transport races
  }
}

async function pushFilterState(player: any, desired: MusicFilterId | null) {
  const filters = player.filters;
  if (!filters) return;

  // Always clear server-side first — skipping leave a stuck timescale (sounds sped up).
  if (typeof filters.clearFilters === 'function') {
    await filters.clearFilters();
  } else {
    clearFilterStateLocal(filters);
    await flushPlayerFilters(player);
  }

  if (!desired) {
    // Extra unity ping so the node cannot keep a leftover rate > 1.
    filters.timescale = { speed: 1.0, pitch: 1.0, rate: 1.0 };
    await flushPlayerFilters(player);
    filters.timescale = null;
    await flushPlayerFilters(player);
    player._syncedFilter = null;
    return;
  }

  // clearFilters wiped local state — re-apply the chosen effect once.
  clearFilterStateLocal(filters);
  applyFilterEffectLocal(filters, desired);
  await flushPlayerFilters(player);
  player._syncedFilter = desired;
}

function filterLooksApplied(filters: any, desired: MusicFilterId) {
  switch (desired) {
    case 'bassboost':
      return Array.isArray(filters?.equalizer) && filters.equalizer.length > 0;
    case 'nightcore':
      return Boolean(filters?.timescale?.rate && Number(filters.timescale.rate) > 1.05);
    case 'vaporwave':
      return Boolean(filters?.timescale?.pitch && Number(filters.timescale.pitch) < 0.95);
    case 'slowmode':
      return Boolean(filters?.timescale?.rate && Number(filters.timescale.rate) < 0.95);
    case '8d':
      return Boolean(filters?.rotation);
    case 'karaoke':
      return Boolean(filters?.karaoke);
    default:
      return false;
  }
}

function hasStuckSpeedFilter(filters: any) {
  if (!filters?.timescale) return false;
  const { speed = 1, pitch = 1, rate = 1 } = filters.timescale;
  return (
    Math.abs(Number(speed) - 1) > 0.02 ||
    Math.abs(Number(pitch) - 1) > 0.02 ||
    Math.abs(Number(rate) - 1) > 0.02
  );
}

function isFilterSyncCurrent(player: any, desired: MusicFilterId | null) {
  if (player._syncedFilter !== desired) return false;
  if (desired) return filterLooksApplied(player.filters, desired);
  // Clean intent — still resync if local state still holds a timescale.
  return !hasPendingFilterPayload(player.filters) && !hasStuckSpeedFilter(player.filters);
}

/** Sync volume + desired filter. Avoid clearFilters every track (Soundy leaves filters alone). */
export async function syncPlayerAudioState(
  player: any,
  options?: { force?: boolean },
) {
  if (!player) return;

  const savedVolume = getPlayerVolumePercent(player);
  const desired = normalizeDesiredFilter(player.activeFilter as MusicFilterId | null);

  if (!options?.force && isFilterSyncCurrent(player, desired)) {
    player.activeFilter = desired;
    setPlayerVolume(player, savedVolume);
    return;
  }

  // Soft path: only force-clear when dirty (stuck timescale) or explicit force (migrate/recovery).
  const dirty =
    Boolean(options?.force) ||
    hasStuckSpeedFilter(player.filters) ||
    (desired === null && hasPendingFilterPayload(player.filters)) ||
    (desired !== null && !filterLooksApplied(player.filters, desired));

  if (!dirty) {
    player.activeFilter = desired;
    player._syncedFilter = desired;
    setPlayerVolume(player, savedVolume);
    return;
  }

  if (!player.filters) {
    player.activeFilter = desired;
    setPlayerVolume(player, savedVolume);
    return;
  }

  await pushFilterState(player, desired);
  player.activeFilter = desired;
  setPlayerVolume(player, savedVolume);
}

export async function applyMusicFilter(player: any, filterId: MusicFilterId) {
  if (!player?.filters) return filterId;

  const savedVolume = getPlayerVolumePercent(player);
  const desired = normalizeDesiredFilter(filterId);

  await pushFilterState(player, desired);
  player.activeFilter = desired;
  setPlayerVolume(player, savedVolume);
  return desired ?? 'none';
}
