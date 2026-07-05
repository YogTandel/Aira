import { fetchDriverStandings, fetchSeasonDrivers } from '@/f1/jolpicaClient';

function normalize(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export type MatchedDriver = {
  driverId: string;
  code?: string;
  givenName: string;
  familyName: string;
  display: string;
};

export async function matchDriverInput(
  input: string,
  year: number | 'current',
): Promise<MatchedDriver | null> {
  const query = input.trim();
  if (!query) return null;

  const drivers =
    (await fetchSeasonDrivers(year)) ??
    (await fetchDriverStandings(year)).standings.map((s) => s.driver);

  const nq = normalize(query);

  for (const d of drivers) {
    const code = d.code ?? '';
    const given = d.givenName ?? '';
    const family = d.familyName ?? '';
    const full = `${given} ${family}`.trim();
    const candidates = [
      d.driverId,
      code,
      given,
      family,
      full,
      `${family} ${given}`,
    ].filter(Boolean);

    if (candidates.some((c) => normalize(String(c)) === nq)) {
      return {
        driverId: d.driverId,
        code: d.code,
        givenName: given,
        familyName: family,
        display: full || code || d.driverId,
      };
    }
  }

  for (const d of drivers) {
    const full = `${d.givenName ?? ''} ${d.familyName ?? ''}`.trim();
    const nf = normalize(full);
    const nc = normalize(d.code ?? '');
    if ((nf && nf.includes(nq)) || (nc && nc.includes(nq)) || normalize(d.driverId).includes(nq)) {
      return {
        driverId: d.driverId,
        code: d.code,
        givenName: d.givenName,
        familyName: d.familyName,
        display: full || d.code || d.driverId,
      };
    }
  }

  return null;
}

export function driverDisplayName(d: {
  code?: string;
  givenName?: string;
  familyName?: string;
  driverId?: string;
}) {
  const code = d.code ? `**${d.code}**` : '';
  const name = `${d.givenName ?? ''} ${d.familyName ?? ''}`.trim();
  return code || name || d.driverId || 'Unknown';
}
