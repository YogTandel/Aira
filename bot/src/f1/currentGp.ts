import { fetchNextRace, fetchSeasonCalendar, sessionUnix } from '@/f1/jolpicaClient';
import type { CurrentGpInfo, F1Race, F1SessionSlot } from '@/f1/types';

const RACE_END_BUFFER_MS = 3 * 60 * 60 * 1000;

function earliestSessionMs(race: F1Race) {
  const slots = collectSessionSlots(race);
  const times = slots
    .map((s) => sessionUnix(s.date, s.time))
    .filter((t): t is number => t !== null);
  if (!times.length) {
    const raceStart = sessionUnix(race.date, race.time);
    return raceStart ? raceStart * 1000 : null;
  }
  return Math.min(...times) * 1000;
}

function raceEndMs(race: F1Race) {
  const start = sessionUnix(race.date, race.time);
  if (!start) return null;
  return start * 1000 + RACE_END_BUFFER_MS;
}

export function collectSessionSlots(race: F1Race): F1SessionSlot[] {
  const slots: F1SessionSlot[] = [];
  if (race.FirstPractice) {
    slots.push({ label: 'Practice 1', emoji: '🚦', ...race.FirstPractice });
  }
  if (race.SecondPractice) {
    slots.push({ label: 'Practice 2', emoji: '🚦', ...race.SecondPractice });
  }
  if (race.ThirdPractice) {
    slots.push({ label: 'Practice 3', emoji: '🚦', ...race.ThirdPractice });
  }
  if (race.SprintQualifying) {
    slots.push({ label: 'Sprint Shootout', emoji: '⏱️', ...race.SprintQualifying });
  }
  if (race.Sprint) {
    slots.push({ label: 'Sprint', emoji: '🏁', ...race.Sprint });
  }
  if (race.Qualifying) {
    slots.push({ label: 'Qualifying', emoji: '⏱️', ...race.Qualifying });
  }
  slots.push({ label: 'Grand Prix', emoji: '🏁', date: race.date, time: race.time });
  return slots;
}

export function findSoonestSession(race: F1Race, nowMs = Date.now()) {
  const slots = collectSessionSlots(race);
  let best: (F1SessionSlot & { unix: number }) | null = null;

  for (const slot of slots) {
    const unix = sessionUnix(slot.date, slot.time);
    if (unix === null) continue;
    const ms = unix * 1000;
    if (ms >= nowMs && (!best || ms < best.unix * 1000)) {
      best = { ...slot, unix };
    }
  }

  if (best) return best;

  for (const slot of slots) {
    const unix = sessionUnix(slot.date, slot.time);
    if (unix !== null) return { ...slot, unix };
  }
  return null;
}

export async function resolveCurrentGp(): Promise<CurrentGpInfo | null> {
  const year = new Date().getUTCFullYear();
  const calendar = await fetchSeasonCalendar(year);
  const now = Date.now();

  for (const race of calendar) {
    const start = earliestSessionMs(race);
    const end = raceEndMs(race);
    if (start !== null && end !== null && now >= start && now <= end) {
      return { race, mode: 'live' };
    }
  }

  const next = await fetchNextRace();
  if (next) return { race: next, mode: 'upcoming' };
  return calendar[0] ? { race: calendar[0], mode: 'upcoming' } : null;
}

export function findCalendarMarkerIndex(races: F1Race[], nowMs = Date.now()) {
  for (let i = 0; i < races.length; i++) {
    const race = races[i];
    const start = earliestSessionMs(race);
    const end = raceEndMs(race);
    if (start !== null && end !== null && nowMs <= end) {
      return i;
    }
    const raceDay = sessionUnix(race.date, race.time);
    if (raceDay && raceDay * 1000 >= nowMs) return i;
  }
  return races.length - 1;
}
