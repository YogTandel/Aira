import type { NotifyPlatform } from '@/social/notify/db';
import type { SocialStreamSnapshot } from '@/db/schema';

export type StreamTemplateVars = {
  name: string;
  url: string;
  title?: string;
  game?: string;
  duration?: string;
};

export function streamProfileUrl(platform: NotifyPlatform, login: string): string {
  if (platform === 'twitch') return `https://twitch.tv/${login}`;
  if (platform === 'youtube') return `https://www.youtube.com/channel/${login}`;
  return `https://kick.com/${login}`;
}

export function applyStreamTemplate(template: string, vars: StreamTemplateVars): string {
  return template
    .replace(/\{\{name\}\}/gi, vars.name)
    .replace(/\{\{url\}\}/gi, vars.url)
    .replace(/\{\{title\}\}/gi, vars.title ?? vars.name)
    .replace(/\{\{game\}\}/gi, vars.game ?? 'No game')
    .replace(/\{\{duration\}\}/gi, vars.duration ?? '');
}

export function templateVarsFromSnapshot(
  platform: NotifyPlatform,
  target: string,
  snapshot: SocialStreamSnapshot,
): StreamTemplateVars {
  const login = snapshot.login ?? target;
  return {
    name: snapshot.displayName ?? login,
    url: streamProfileUrl(platform, login),
    title: snapshot.title,
    game: snapshot.game,
    duration: snapshot.vodDuration,
  };
}

export function formatStreamDuration(ms: number): string {
  if (ms <= 0) return '0m';
  const totalMinutes = Math.floor(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

/** Parse Twitch VOD duration like "1h2m3s" to a short label. */
export function parseTwitchVodDuration(raw?: string): string {
  if (!raw) return '';
  const h = raw.match(/(\d+)h/)?.[1];
  const m = raw.match(/(\d+)m/)?.[1];
  const parts: string[] = [];
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  return parts.join(' ') || raw;
}
