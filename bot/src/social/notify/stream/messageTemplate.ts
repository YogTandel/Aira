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
  if (platform === 'youtube') {
    if (login.startsWith('UC') && login.length >= 20) {
      return `https://www.youtube.com/channel/${login}`;
    }
    return `https://www.youtube.com/@${login.replace(/^@/, '')}`;
  }
  return `https://kick.com/${login}`;
}

/** Extract an 11-char YouTube video id from common URL shapes. */
export function extractYoutubeVideoId(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      return id && /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith('youtube.com') || host === 'music.youtube.com' || host === 'm.youtube.com') {
      const shorts = parsed.pathname.match(/^\/shorts\/([\w-]{11})/);
      if (shorts) return shorts[1];
      const live = parsed.pathname.match(/^\/live\/([\w-]{11})/);
      if (live) return live[1];
      const v = parsed.searchParams.get('v');
      if (v && /^[\w-]{11}$/.test(v)) return v;
    }
  } catch {
    // ignore
  }
  return null;
}

/** Official YouTube URL — shorts use youtu.be, everything else watch?v=. */
export function youtubeOfficialUrl(
  videoId: string,
  kind: 'short' | 'video' | 'live' | 'premiere' = 'video',
): string {
  if (kind === 'short') return `https://youtu.be/${videoId}`;
  return `https://www.youtube.com/watch?v=${videoId}`;
}

/**
 * Official platform URL for Discord native embeds (YouTube / Twitch only).
 * Returns null for Kick — Kick links do not unfurl well; use the custom embed.
 */
export function streamOfficialContentUrl(
  platform: NotifyPlatform,
  target: string,
  snapshot: SocialStreamSnapshot,
  status: 'online' | 'offline',
): string | null {
  if (platform === 'kick') return null;

  if (platform === 'twitch') {
    if (status === 'offline' && snapshot.vodUrl) return snapshot.vodUrl;
    const login = snapshot.login ?? target;
    return `https://twitch.tv/${login}`;
  }

  // youtube
  const videoId =
    extractYoutubeVideoId(snapshot.vodUrl) ??
    (snapshot.vodId && /^[\w-]{11}$/.test(snapshot.vodId) ? snapshot.vodId : null);
  if (videoId) {
    return youtubeOfficialUrl(videoId, snapshot.broadcastKind === 'premiere' ? 'premiere' : 'live');
  }
  return streamProfileUrl('youtube', snapshot.login ?? target);
}

export function applyStreamTemplate(template: string, vars: StreamTemplateVars): string {
  return template
    .replace(/\{\{name\}\}/gi, vars.name)
    .replace(/\{\{url\}\}/gi, vars.url)
    .replace(/\{\{title\}\}/gi, vars.title ?? vars.name)
    .replace(/\{\{game\}\}/gi, vars.game ?? 'No game')
    .replace(/\{\{duration\}\}/gi, vars.duration ?? '');
}

export type PostTemplateVars = {
  name: string;
  url: string;
  title?: string;
  caption?: string;
};

export function applyPostTemplate(template: string, vars: PostTemplateVars): string {
  return template
    .replace(/\{\{name\}\}/gi, vars.name)
    .replace(/\{\{url\}\}/gi, vars.url)
    .replace(/\{\{title\}\}/gi, vars.title ?? vars.name)
    .replace(/\{\{caption\}\}/gi, vars.caption ?? '');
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
