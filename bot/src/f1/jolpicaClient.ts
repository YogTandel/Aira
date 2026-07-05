import { logger } from '@/utils/logger';
import { F1_CACHE_TTL, f1CacheGet, f1CacheSet } from '@/f1/cache';
import type {
  F1ConstructorStanding,
  F1DriverStanding,
  F1QualifyingResult,
  F1Race,
  F1RaceResult,
  F1StandingsMeta,
} from '@/f1/types';

const BASE = 'https://api.jolpi.ca/ergast/f1';

type MRData<T> = {
  MRData?: {
    total?: string;
    RaceTable?: T;
    StandingsTable?: T;
  };
};

function parseRace(raw: any): F1Race {
  const circuit = raw.Circuit ?? {};
  const location = circuit.Location ?? {};
  return {
    season: String(raw.season ?? ''),
    round: String(raw.round ?? ''),
    raceName: raw.raceName ?? 'Grand Prix',
    date: raw.date ?? '',
    time: raw.time,
    circuitId: circuit.circuitId ?? '',
    circuitName: circuit.circuitName ?? '',
    locality: location.locality ?? '',
    country: location.country ?? '',
    url: raw.url,
    FirstPractice: raw.FirstPractice,
    SecondPractice: raw.SecondPractice,
    ThirdPractice: raw.ThirdPractice,
    Qualifying: raw.Qualifying,
    Sprint: raw.Sprint,
    SprintQualifying: raw.SprintQualifying,
  };
}

async function fetchJson<T>(path: string, cacheKey: string, ttl: number): Promise<T> {
  const cached = await f1CacheGet<T>(cacheKey);
  if (cached) return cached;

  const url = `${BASE}/${path.replace(/^\//, '')}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'AiraDiscordBot/1.0' } });
  if (!res.ok) {
    throw new Error(`Jolpica ${res.status}: ${path}`);
  }

  const data = (await res.json()) as T;
  await f1CacheSet(cacheKey, data, ttl);
  return data;
}

export function currentSeasonYear() {
  return new Date().getUTCFullYear();
}

export async function fetchSeasonCalendar(year: number | 'current') {
  const path = year === 'current' ? 'current.json' : `${year}.json`;
  const data = await fetchJson<MRData<{ season: string; Races: any[] }>>(
    path,
    `calendar:${year}`,
    F1_CACHE_TTL.schedule,
  );
  const races = data.MRData?.RaceTable?.Races ?? [];
  return races.map(parseRace);
}

export async function fetchNextRace() {
  const data = await fetchJson<MRData<{ Races: any[] }>>(
    'current/next.json',
    'next',
    F1_CACHE_TTL.schedule,
  );
  const raw = data.MRData?.RaceTable?.Races?.[0];
  return raw ? parseRace(raw) : null;
}

export async function fetchLastRaceResults() {
  const data = await fetchJson<MRData<{ Races: any[] }>>(
    'current/last/results.json',
    'last:results',
    F1_CACHE_TTL.results,
  );
  const raceRaw = data.MRData?.RaceTable?.Races?.[0];
  if (!raceRaw) return null;
  const race = parseRace(raceRaw);
  const results: F1RaceResult[] = (raceRaw.Results ?? []).map((r: any) => ({
    position: String(r.position),
    positionText: String(r.positionText),
    points: String(r.points ?? '0'),
    driver: r.Driver,
    constructor: r.Constructor,
    status: r.status ?? '',
    grid: String(r.grid ?? ''),
    Time: r.Time,
    FastestLap: r.FastestLap,
  }));
  return { race, results };
}

export async function fetchRaceResults(season: number, round: number) {
  const data = await fetchJson<MRData<{ Races: any[] }>>(
    `${season}/${round}/results.json`,
    `results:${season}:${round}`,
    F1_CACHE_TTL.results,
  );
  const raceRaw = data.MRData?.RaceTable?.Races?.[0];
  if (!raceRaw) return null;
  const race = parseRace(raceRaw);
  const results: F1RaceResult[] = (raceRaw.Results ?? []).map((r: any) => ({
    position: String(r.position),
    positionText: String(r.positionText),
    points: String(r.points ?? '0'),
    driver: r.Driver,
    constructor: r.Constructor,
    status: r.status ?? '',
    grid: String(r.grid ?? ''),
    Time: r.Time,
    FastestLap: r.FastestLap,
  }));
  return { race, results };
}

export async function fetchDriverStandings(year: number | 'current') {
  const path =
    year === 'current' || year === currentSeasonYear()
      ? 'current/driverStandings.json'
      : `${year}/driverStandings.json`;
  const data = await fetchJson<MRData<{ season: string; round?: string; StandingsLists: any[] }>>(
    path,
    `standings:drivers:${year}`,
    F1_CACHE_TTL.standings,
  );
  const list = data.MRData?.StandingsTable?.StandingsLists?.[0];
  const meta: F1StandingsMeta = {
    season: data.MRData?.StandingsTable?.season ?? String(year),
    round: data.MRData?.StandingsTable?.round,
  };
  const standings: F1DriverStanding[] = (list?.DriverStandings ?? []).map((s: any) => ({
    position: String(s.position),
    points: String(s.points ?? '0'),
    wins: String(s.wins ?? '0'),
    driver: s.Driver,
    constructors: s.Constructors ?? [],
  }));
  return { meta, standings };
}

export async function fetchConstructorStandings(year: number | 'current') {
  const path =
    year === 'current' || year === currentSeasonYear()
      ? 'current/constructorStandings.json'
      : `${year}/constructorStandings.json`;
  const data = await fetchJson<MRData<{ season: string; round?: string; StandingsLists: any[] }>>(
    path,
    `standings:constructors:${year}`,
    F1_CACHE_TTL.standings,
  );
  const list = data.MRData?.StandingsTable?.StandingsLists?.[0];
  const meta: F1StandingsMeta = {
    season: data.MRData?.StandingsTable?.season ?? String(year),
    round: data.MRData?.StandingsTable?.round,
  };
  const standings: F1ConstructorStanding[] = (list?.ConstructorStandings ?? []).map(
    (s: any) => ({
      position: String(s.position),
      points: String(s.points ?? '0'),
      wins: String(s.wins ?? '0'),
      constructor: s.Constructor,
    }),
  );
  return { meta, standings };
}

export async function fetchQualifying(year: number | 'current', round?: number | 'last') {
  let path: string;
  if (round === 'last') path = 'current/last/qualifying.json';
  else if (round) path = `${year}/${round}/qualifying.json`;
  else path = 'current/last/qualifying.json';

  const data = await fetchJson<MRData<{ Races: any[] }>>(
    path,
    `quali:${year}:${round ?? 'last'}`,
    F1_CACHE_TTL.quali,
  );
  const raceRaw = data.MRData?.RaceTable?.Races?.[0];
  if (!raceRaw) return null;
  const race = parseRace(raceRaw);
  const results: F1QualifyingResult[] = (raceRaw.QualifyingResults ?? []).map((r: any) => ({
    position: String(r.position),
    driver: r.Driver,
    constructor: r.Constructor,
    Q1: r.Q1,
    Q2: r.Q2,
    Q3: r.Q3,
  }));
  return { race, results };
}

export async function fetchSprint(year: number | 'current', round?: number | 'last') {
  let path: string;
  if (round === 'last') path = 'current/last/sprint.json';
  else if (round) path = `${year}/${round}/sprint.json`;
  else path = 'current/last/sprint.json';

  const data = await fetchJson<MRData<{ Races: any[] }>>(
    path,
    `sprint:${year}:${round ?? 'last'}`,
    F1_CACHE_TTL.sprint,
  );
  const raceRaw = data.MRData?.RaceTable?.Races?.[0];
  if (!raceRaw?.SprintResults && !raceRaw?.Results) return null;
  const race = parseRace(raceRaw);
  const rawResults = raceRaw.SprintResults ?? raceRaw.Results ?? [];
  const results: F1RaceResult[] = rawResults.map((r: any) => ({
    position: String(r.position),
    positionText: String(r.positionText),
    points: String(r.points ?? '0'),
    driver: r.Driver,
    constructor: r.Constructor,
    status: r.status ?? '',
    grid: String(r.grid ?? ''),
    Time: r.Time,
  }));
  return { race, results };
}

export async function fetchSeasonDrivers(year: number | 'current') {
  const path = year === 'current' ? 'current/drivers.json' : `${year}/drivers.json`;
  try {
    const data = await fetchJson<{ MRData?: { DriverTable?: { Drivers: any[] } } }>(
      path,
      `drivers:${year}`,
      F1_CACHE_TTL.drivers,
    );
    return data.MRData?.DriverTable?.Drivers ?? [];
  } catch (err) {
    logger.warn('[F1] driver list fetch failed, using standings', err);
    const { standings } = await fetchDriverStandings(year);
    return standings.map((s) => s.driver);
  }
}

export function sessionUnix(date: string, time?: string) {
  if (!date) return null;
  const iso = time ? `${date}T${time}` : `${date}T00:00:00Z`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
}
