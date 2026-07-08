const UA =
  'Mozilla/5.0 (compatible; AiraBot/1.0; +https://github.com/YogTandel/Aira)';

export async function fetchText(url: string, init?: RequestInit): Promise<string> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'User-Agent': UA,
      Accept: 'application/json, application/xml, text/xml, text/html, */*',
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'User-Agent': UA,
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json() as Promise<T>;
}

export function normalizeTarget(input: string): string {
  return input.trim().replace(/^@/, '').toLowerCase();
}

export function parseTargetFromUrl(
  input: string,
  hostPattern: RegExp,
): string | null {
  try {
    const url = input.includes('://') ? new URL(input) : new URL(`https://${input}`);
    if (!hostPattern.test(url.hostname)) return null;
    const segment = url.pathname.split('/').filter(Boolean)[0];
    return segment ? normalizeTarget(segment) : null;
  } catch {
    return null;
  }
}
