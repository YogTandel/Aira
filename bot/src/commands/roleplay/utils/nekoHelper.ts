const NEKO_ENDPOINTS: Record<string, string> = {
  hug: 'hug',
  kiss: 'kiss',
  pat: 'pat',
  slap: 'slap',
  poke: 'poke',
  tickle: 'tickle',
  wink: 'wink',
  blush: 'blush',
  cry: 'cry',
  dance: 'dance',
  laugh: 'laugh',
  smile: 'smile',
  sleep: 'sleep',
  shrug: 'shrug',
  facepalm: 'facepalm',
  thumbsup: 'thumbsup',
  run: 'run',
  eat: 'feed',
  deathstare: 'stare',
};

export function hasNekoEndpoint(action: string) {
  return Object.prototype.hasOwnProperty.call(NEKO_ENDPOINTS, action);
}

export async function getNekoGif(action: string): Promise<string | null> {
  const endpoint = NEKO_ENDPOINTS[action];
  if (!endpoint) return null;

  try {
    const res = await fetch(`https://nekos.best/api/v2/${endpoint}`);
    if (!res.ok) return null;

    const data = (await res.json()) as { results?: Array<{ url?: string }> };
    return data.results?.[0]?.url ?? null;
  } catch {
    return null;
  }
}
