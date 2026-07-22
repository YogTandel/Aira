import { createHash } from 'crypto';

const API_BASE = 'https://ws.audioscrobbler.com/2.0/';

export class LastFmError extends Error {
  code?: number;
  constructor(message: string, code?: number) {
    super(message);
    this.code = code;
  }
}

function getCredentials() {
  const apiKey = process.env.LASTFM_API_KEY?.trim();
  const sharedSecret = process.env.LASTFM_SHARED_SECRET?.trim();
  if (!apiKey || !sharedSecret) return null;
  return { apiKey, sharedSecret };
}

export function isLastFmConfigured(): boolean {
  return getCredentials() !== null;
}

function signParams(params: Record<string, string>, sharedSecret: string): string {
  const payload = Object.keys(params)
    .sort((a, b) => a.localeCompare(b))
    .map((key) => `${key}${params[key]}`)
    .join('');
  return createHash('md5').update(payload + sharedSecret, 'utf8').digest('hex');
}

async function callLastFm(
  method: string,
  params: Record<string, string | undefined>,
  httpMethod: 'GET' | 'POST' = 'POST',
): Promise<any> {
  const creds = getCredentials();
  if (!creds) throw new LastFmError('Last.fm is not configured on this bot.');

  const cleanParams: Record<string, string> = { method, api_key: creds.apiKey };
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) cleanParams[key] = value;
  }

  const signature = signParams(cleanParams, creds.sharedSecret);
  const body = new URLSearchParams({ ...cleanParams, api_sig: signature, format: 'json' });

  const url = httpMethod === 'GET' ? `${API_BASE}?${body.toString()}` : API_BASE;
  const res = await fetch(url, {
    method: httpMethod,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: httpMethod === 'POST' ? body : undefined,
  });

  const json: any = await res.json().catch(() => null);

  if (!res.ok || json?.error) {
    throw new LastFmError(json?.message ?? `Last.fm request failed (${res.status})`, json?.error);
  }

  return json;
}

/** Step 1 of the web auth flow — fetches an unauthorized request token. */
export async function getRequestToken(): Promise<string> {
  const json = await callLastFm('auth.getToken', {}, 'GET');
  const token = json?.token;
  if (!token) throw new LastFmError('Last.fm did not return a request token.');
  return token;
}

export function buildLastFmAuthorizeUrl(apiKey: string, token: string): string {
  return `https://www.last.fm/api/auth/?api_key=${encodeURIComponent(apiKey)}&token=${encodeURIComponent(token)}`;
}

export function getLastFmApiKey(): string | null {
  return process.env.LASTFM_API_KEY?.trim() || null;
}

/** Step 3 of the web auth flow — exchanges an authorized token for a session key. */
export async function getSession(token: string): Promise<{ sessionKey: string; username: string }> {
  const json = await callLastFm('auth.getSession', { token }, 'GET');
  const sessionKey = json?.session?.key;
  const name = json?.session?.name;
  if (!sessionKey || !name) {
    throw new LastFmError('Last.fm did not return a valid session.');
  }
  return { sessionKey, username: name };
}

export interface LastFmTrackInfo {
  artist: string;
  track: string;
  album?: string | null;
  durationSec?: number | null;
}

export async function updateNowPlaying(sessionKey: string, track: LastFmTrackInfo): Promise<void> {
  await callLastFm('track.updateNowPlaying', {
    sk: sessionKey,
    artist: track.artist,
    track: track.track,
    album: track.album ?? undefined,
    duration: track.durationSec ? String(track.durationSec) : undefined,
  });
}

export async function scrobbleTrack(
  sessionKey: string,
  track: LastFmTrackInfo,
  startedAtUnixSec: number,
): Promise<void> {
  await callLastFm('track.scrobble', {
    sk: sessionKey,
    artist: track.artist,
    track: track.track,
    album: track.album ?? undefined,
    duration: track.durationSec ? String(track.durationSec) : undefined,
    timestamp: String(startedAtUnixSec),
    chosenByUser: '1',
  });
}
