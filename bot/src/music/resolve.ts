import { LAVALINK_DEFAULT_SEARCH } from '@/config/lavalink';
import { extractSpotifyTrackId, fetchSpotifyTrackMeta } from '@/music/spotifyApi';
import { formatDurationLabel } from '@/music/utils';
import { logger } from '@/utils/logger';

const SPOTIFY_URL = /(?:https?:\/\/)?(?:open\.)?spotify\.com\//i;
const SPOTIFY_SHORT = /(?:https?:\/\/)?spotify\.link\//i;
const SPOTIFY_URI = /^spotify:/i;
const YOUTUBE_URL =
  /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/|youtu\.be\/|music\.youtube\.com\/)/i;

const URL_PREFIX = /^https?:\/\//i;

/** Domains users paste without https:// */
const BARE_LINK =
  /^(www\.)?(youtube\.com|youtu\.be|music\.youtube\.com|open\.spotify\.com|spotify\.link|soundcloud\.com|on\.soundcloud\.com|deezer\.com|music\.apple\.com|twitch\.tv|vimeo\.com|bandcamp\.com)\//i;

/** Prefer Spotify catalog for /play + prefix + autocomplete (clean title/art). */
const TEXT_SEARCH_PLATFORMS: SearchPlatform[] = ['spsearch', 'scsearch', 'ytmsearch', 'ytsearch'];

type SearchPlatform = 'spsearch' | 'ytmsearch' | 'ytsearch' | 'scsearch';

function trackSourceName(track: any) {
  return String(track?.info?.sourceName ?? '').toLowerCase();
}

function trackUri(track: any) {
  return String(track?.info?.uri ?? '');
}

export function isYouTubeBackedTrack(track: any) {
  const source = trackSourceName(track);
  if (source === 'youtube' || source === 'youtubemusic') return true;
  return YOUTUBE_URL.test(trackUri(track));
}

export function isSoundCloudTrack(track: any) {
  const source = trackSourceName(track);
  return source === 'soundcloud' || /soundcloud\.com/i.test(trackUri(track));
}

/** Keep SoundCloud/HTTP stream; attach Spotify display meta without mutating Riffy's readonly info. */
function adoptDisplayMeta(from: any, onto: any) {
  if (!from?.info || !onto) return onto;

  const title = from.info.title ?? from.spotifyMeta?.title;
  const author = from.info.author ?? from.spotifyMeta?.author;
  const art =
    from.info.artworkUrl ??
    from.info.thumbnail ??
    from.spotifyMeta?.thumbnail;

  onto.spotifyMeta = {
    ...(onto.spotifyMeta ?? {}),
    ...(title ? { title } : {}),
    ...(author ? { author } : {}),
    ...(art ? { thumbnail: art } : {}),
    ...(typeof from.info.length === 'number' && from.info.length > 0
      ? { length: from.info.length }
      : from.spotifyMeta?.length
        ? { length: from.spotifyMeta.length }
        : {}),
  };

  return onto;
}

export function isSpotifyUrl(query: string) {
  return SPOTIFY_URL.test(query) || SPOTIFY_SHORT.test(query) || SPOTIFY_URI.test(query);
}

export function isYouTubeUrl(query: string) {
  return YOUTUBE_URL.test(query);
}

export function isMusicUrl(query: string) {
  const normalized = normalizeMusicQuery(query);
  return URL_PREFIX.test(normalized) || SPOTIFY_URI.test(normalized);
}

function canonicalAutocompleteUrl(query: string) {
  const normalized = normalizeMusicQuery(query);

  const spotifyTrackId = extractSpotifyTrackId(normalized);
  if (spotifyTrackId) {
    return `https://open.spotify.com/track/${spotifyTrackId}`;
  }

  try {
    const url = new URL(normalized);
    return `${url.origin}${url.pathname}`.slice(0, 100);
  } catch {
    return normalized.slice(0, 100);
  }
}

function buildAutocompleteChoice(name: string, url: string) {
  const label = name.length > 100 ? `${name.substring(0, 97)}...` : name;
  return {
    name: label,
    value: canonicalAutocompleteUrl(url),
  };
}

function isLikelyCompleteMusicUrl(query: string) {
  const normalized = normalizeMusicQuery(query);
  if (!isMusicUrl(normalized)) return false;

  if (isSpotifyUrl(normalized)) {
    if (/\/track\//i.test(normalized)) return Boolean(extractSpotifyTrackId(normalized));
    if (/\/(album|playlist)\/[A-Za-z0-9]{22}/i.test(normalized)) return true;
    return false;
  }

  if (isYouTubeUrl(normalized)) {
    return (
      /youtu\.be\/[\w-]{11}/i.test(normalized) ||
      /[?&]v=[\w-]{11}/i.test(normalized) ||
      /youtube\.com\/shorts\/[\w-]{11}/i.test(normalized) ||
      /music\.youtube\.com\/watch\?v=[\w-]{11}/i.test(normalized)
    );
  }

  try {
    const url = new URL(normalized);
    return url.pathname.length > 1;
  } catch {
    return false;
  }
}

async function resolveUrlMusicSuggestions(riffy: any, query: string, requester: any) {
  const normalized = normalizeMusicQuery(query);
  if (!isLikelyCompleteMusicUrl(normalized)) return [];

  const spotifyTrackId = extractSpotifyTrackId(normalized);
  if (spotifyTrackId) {
    const meta = await fetchSpotifyTrackMeta(spotifyTrackId);
    if (meta) {
      const duration = meta.durationMs > 0 ? ` · ${formatDurationLabel(meta.durationMs)}` : '';
      return [
        buildAutocompleteChoice(
          `${meta.title} — ${meta.artist}${duration}`,
          normalized,
        ),
      ];
    }
  }

  try {
    const resolved = (await riffy.resolve({ query: normalized, requester })) as any;
    const { loadType, tracks, playlistInfo } = resolved;

    if (!isResolvableLoadType(loadType) || !tracks?.length) return [];

    if (isPlaylistLoadType(loadType)) {
      const name = playlistInfo?.name ?? 'Playlist';
      return [
        buildAutocompleteChoice(
          `📋 ${name} — ${tracks.length} tracks`,
          normalized,
        ),
      ];
    }

    const track = tracks[0];
    const title = track.info.title ?? 'Unknown';
    const author = track.info.author ? ` — ${track.info.author}` : '';
    const lengthMs = track.info.length ?? 0;
    const duration = lengthMs > 0 ? ` · ${formatDurationLabel(lengthMs)}` : '';

    return [buildAutocompleteChoice(`${title}${author}${duration}`, normalized)];
  } catch {
    return [];
  }
}

export function normalizeMusicQuery(query: string) {
  const trimmed = decodeHtmlEntities(query).trim();
  if (!trimmed) return trimmed;

  if (URL_PREFIX.test(trimmed)) return trimmed;

  if (BARE_LINK.test(trimmed) || trimmed.startsWith('www.')) {
    return `https://${trimmed}`;
  }

  return trimmed;
}

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

/** Strip Discord/HTML/markdown wrappers so Lavalink gets a plain URL. */
export function sanitizeRawMusicQuery(text: string): string {
  let input = decodeHtmlEntities(text).trim();
  if (!input) return input;

  const hrefs = [...input.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]!.trim());
  if (hrefs.length) return hrefs.join('\n');

  if (/<[a-z][\s\S]*?>/i.test(input)) {
    input = input
      .replace(/<[^>]+>/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const markdown = [...input.matchAll(/\[[^\]]*]\(\s*(https?:\/\/[^)\s]+)\s*\)/gi)].map(
    (m) => m[1]!.trim(),
  );
  if (markdown.length) return markdown.join('\n');

  return input;
}

export function extractYouTubeVideoId(url: string) {
  const normalized = normalizeMusicQuery(url);

  const short = normalized.match(/youtu\.be\/([\w-]{11})/i);
  if (short?.[1]) return short[1];

  const watch = normalized.match(/[?&]v=([\w-]{11})/i);
  if (watch?.[1]) return watch[1];

  const shorts = normalized.match(/youtube\.com\/shorts\/([\w-]{11})/i);
  if (shorts?.[1]) return shorts[1];

  return null;
}

/** Normalize URLs before sending to Lavalink (no HTML, no tracking junk). */
export function canonicalMusicUrl(url: string): string {
  const clean = normalizeMusicQuery(trimUrlTail(url));

  if (isYouTubeUrl(clean)) {
    const id = extractYouTubeVideoId(clean);
    if (id) return `https://www.youtube.com/watch?v=${id}`;
  }

  if (isSpotifyUrl(clean)) {
    const trackId = extractSpotifyTrackId(clean);
    if (trackId) return `https://open.spotify.com/track/${trackId}`;
  }

  return clean;
}

export function buildMusicQueryFromMessage(message: any): string {
  const parts: string[] = [];

  const content = message.content?.trim();
  if (content) parts.push(content);

  for (const embed of message.embeds ?? []) {
    if (embed.url) parts.push(embed.url);
    if (embed.video?.url) parts.push(embed.video.url);
    if (embed.thumbnail?.url && /spotify\.com|youtu|soundcloud/i.test(embed.thumbnail.url)) {
      parts.push(embed.thumbnail.url);
    }
    if (embed.description) parts.push(embed.description);
    if (embed.author?.url) parts.push(embed.author.url);
  }

  // Discord sometimes wraps bare Spotify links; also scan raw content for URLs.
  const blob = parts.join('\n');
  const urls = extractMusicUrls(blob);
  if (urls.length) return urls.join('\n');

  return sanitizeRawMusicQuery(blob);
}

const HTTP_MUSIC_URL =
  /https?:\/\/(?:(?:[\w-]+\.)?open\.)?spotify\.com\/[\w/?=&%.+-]+|https?:\/\/spotify\.link\/\S+|https?:\/\/(?:www\.)?(?:youtube\.com\/[\w/?=&%.+-]+|youtu\.be\/[\w/?=&%.+-]+|music\.youtube\.com\/[\w/?=&%.+-]+)|https?:\/\/(?:on\.)?soundcloud\.com\/\S+/gi;

function trimUrlTail(url: string) {
  return url.replace(/[>,)\]"']+$/g, '').trim();
}

/** Pull every music URL out of a message (supports multiple links in one paste). */
export function extractMusicUrls(text: string): string[] {
  const source = sanitizeRawMusicQuery(text);
  const found: string[] = [];
  const seen = new Set<string>();

  const push = (raw: string) => {
    const url = canonicalMusicUrl(raw);
    if (!url || !isMusicUrl(url) || seen.has(url)) return;
    seen.add(url);
    found.push(url);
  };

  for (const match of source.matchAll(HTTP_MUSIC_URL)) {
    push(match[0]);
  }

  for (const token of source.split(/\s+/)) {
    const trimmed = token.trim();
    if (!trimmed || /^https?:\/\//i.test(trimmed)) continue;
    const normalized = canonicalMusicUrl(trimmed);
    if (isMusicUrl(normalized)) push(normalized);
  }

  return found;
}

function trackLengthMs(track: any) {
  const length = Number(track?.info?.length ?? track?.info?.duration ?? 0);
  return Number.isFinite(length) && length > 0 ? length : 0;
}

function expectedLengthFromDisplay(displayFrom?: any) {
  return (
    trackLengthMs(displayFrom) ||
    Number(displayFrom?.spotifyMeta?.length ?? 0) ||
    0
  );
}

/** Prefer official-length rematches; avoid hour-long mixes winning over a 5m Spotify track. */
function scoreRematchCandidate(track: any, expectedMs: number) {
  let score = 0;
  const length = trackLengthMs(track);
  const title = String(track?.info?.title ?? '').toLowerCase();

  if (expectedMs > 0 && length > 0) {
    const diff = Math.abs(length - expectedMs);
    const ratio = length / expectedMs;
    if (diff <= 3_000) score += 120;
    else if (diff <= 8_000) score += 90;
    else if (diff <= 15_000) score += 55;
    else if (diff <= 30_000) score += 20;
    else if (ratio >= 1.5 || length - expectedMs >= 90_000) score -= 80;
    else score -= 25;
  }

  if (!isYouTubeBackedTrack(track)) score += 8;
  if (/\b(official audio|official music video|lyrics|topic)\b/.test(title)) score += 12;
  if (/\b(mix|mashup|playlist|compilation|medley|hours?|nightcore|sped ?up)\b/.test(title)) {
    score -= 40;
  }

  return score;
}

function pickBestRematchTrack(tracks: any[], expectedMs: number, options?: { allowYouTube?: boolean }) {
  const pool = tracks.filter((t) => options?.allowYouTube || !isYouTubeBackedTrack(t));
  const candidates = pool.length ? pool : options?.allowYouTube ? tracks : [];
  if (!candidates.length) return null;

  let best = candidates[0];
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const track of candidates.slice(0, 12)) {
    const score = scoreRematchCandidate(track, expectedMs);
    if (score > bestScore) {
      bestScore = score;
      best = track;
    }
  }
  return best;
}

async function resolveViaSearchPlatform(
  riffy: any,
  query: string,
  requester: any,
  platform: SearchPlatform,
  displayFrom?: any,
  options?: { allowYouTube?: boolean },
) {
  try {
    const resolved = (await riffy.resolve({
      query,
      source: platform,
      requester,
    })) as any;
    if (!isResolvableLoadType(resolved.loadType) || !resolved.tracks?.length) {
      logger.warn(
        `[Music] ${platform} empty for "${query}" (loadType=${resolved.loadType ?? 'null'})`,
      );
      return null;
    }

    const expectedMs = expectedLengthFromDisplay(displayFrom);
    let pick = pickBestRematchTrack(resolved.tracks, expectedMs, options);
    if (!pick && platform === 'scsearch') {
      pick = options?.allowYouTube ? resolved.tracks[0] : null;
    }
    if (!pick) return null;
    if (!options?.allowYouTube && isYouTubeBackedTrack(pick)) return null;

    if (displayFrom) adoptDisplayMeta(displayFrom, pick);
    logger.info(
      `[Music] ${platform} match for "${query}": ${pick.info?.title ?? 'Unknown'} (${formatDurationLabel(trackLengthMs(pick))})`,
    );
    return { ...resolved, tracks: [pick, ...resolved.tracks.filter((t: any) => t !== pick)] };
  } catch (err: any) {
    logger.warn(`[Music] ${platform} failed for "${query}": ${err?.message ?? err}`);
    return null;
  }
}

async function resolveViaSoundCloudSearch(
  riffy: any,
  query: string,
  requester: any,
  displayFrom?: any,
  options?: { allowYouTube?: boolean },
) {
  return resolveViaSearchPlatform(riffy, query, requester, 'scsearch', displayFrom, options);
}

async function rematchTrackViaSoundCloud(riffy: any, track: any, requester: any) {
  const title = String(track?.info?.title ?? '').trim();
  if (!title) return null;
  const author = String(track?.info?.author ?? '').trim();
  const query = author ? `${author} - ${title}` : title;
  return resolveViaSoundCloudSearch(riffy, query, requester, track, { allowYouTube: false });
}

async function rematchSearchQueries(
  riffy: any,
  requester: any,
  metaTrack: any,
  searchQueries: string[],
  label: string,
) {
  for (const searchQuery of searchQueries) {
    const sc = await resolveViaSoundCloudSearch(riffy, searchQuery, requester, metaTrack, {
      allowYouTube: false,
    });
    if (sc) return sc;
  }

  for (const searchQuery of searchQueries) {
    for (const platform of ['ytmsearch', 'ytsearch'] as SearchPlatform[]) {
      const yt = await resolveViaSearchPlatform(
        riffy,
        searchQuery,
        requester,
        platform,
        metaTrack,
        { allowYouTube: true },
      );
      if (yt) {
        logger.info(`[Music] Spotify → ${platform} (${label}): ${searchQuery}`);
        return yt;
      }
    }
  }

  return null;
}

/**
 * Spotify URL → bot-side meta → playable SC/YT stream.
 * Never send the Spotify URL to LavaSrc when WARP poisons api.spotify.com (502).
 */
async function resolveSpotifyViaYoutubeSearch(riffy: any, query: string, requester: any) {
  const trackId = extractSpotifyTrackId(query);
  if (!trackId) {
    logger.warn(`[Music] No Spotify track id in: ${query}`);
    return null;
  }

  const meta = await fetchSpotifyTrackMeta(trackId);
  if (!meta) {
    logger.warn(
      `[Music] Spotify meta failed for ${trackId} (Web API + song.link + oEmbed)`,
    );
    return null;
  }

  const metaTrack = {
    info: {
      title: meta.title,
      author: meta.artist,
      artworkUrl: meta.thumbnail,
      thumbnail: meta.thumbnail,
      length: meta.durationMs,
    },
  };

  // Soundy-like: one rematch pass (SC first, then YT) with a short query list.
  const searchQueries = [
    `${meta.artist} - ${meta.title}`,
    meta.title,
  ].filter((q, i, arr) => q && arr.indexOf(q) === i);

  const rematched = await rematchSearchQueries(
    riffy,
    requester,
    metaTrack,
    searchQueries,
    'meta',
  );
  if (rematched) return rematched;

  logger.warn(
    `[Music] Spotify track "${meta.artist} - ${meta.title}" had no SC/YT stream (check WARP for YouTube)`,
  );
  return null;
}

export function isResolvableLoadType(loadType: string | null | undefined) {
  return (
    loadType === 'track' ||
    loadType === 'search' ||
    loadType === 'playlist' ||
    loadType === 'TRACK_LOADED' ||
    loadType === 'SEARCH_RESULT' ||
    loadType === 'PLAYLIST_LOADED'
  );
}

export function isPlaylistLoadType(loadType: string | null | undefined) {
  return loadType === 'playlist' || loadType === 'PLAYLIST_LOADED';
}

function isPlainTextQuery(query: string) {
  return query.length > 0 && !URL_PREFIX.test(query) && !SPOTIFY_URI.test(query);
}

/** Spotify first (metadata), then SoundCloud/YouTube — same for /play, prefix, autocomplete. */
function orderedTextSearchPlatforms(): SearchPlatform[] {
  if (LAVALINK_DEFAULT_SEARCH === 'spsearch') return TEXT_SEARCH_PLATFORMS;
  const rest = TEXT_SEARCH_PLATFORMS.filter((p) => p !== LAVALINK_DEFAULT_SEARCH);
  // Always try Spotify early so /play autocomplete keeps catalog titles/art.
  if (LAVALINK_DEFAULT_SEARCH === 'scsearch') {
    return ['spsearch', 'scsearch', ...rest.filter((p) => p !== 'spsearch' && p !== 'scsearch')];
  }
  return ['spsearch', LAVALINK_DEFAULT_SEARCH, ...rest.filter((p) => p !== 'spsearch')];
}

async function resolvePlainTextQuery(riffy: any, query: string, requester: any) {
  let youtubeFallback: any = null;
  let last: any = null;
  // Soundy-shaped: try Spotify catalog first, then SC, then YT — stop at first playable.
  const platforms = orderedTextSearchPlatforms();

  for (const platform of platforms) {
    try {
      const resolved = (await riffy.resolve({
        query,
        source: platform,
        requester,
      })) as any;

      last = resolved;
      if (!isResolvableLoadType(resolved.loadType) || !resolved.tracks?.length) continue;

      if (platform === 'spsearch') {
        const rematch = await rematchTrackViaSoundCloud(riffy, resolved.tracks[0], requester);
        if (rematch) {
          logger.info(`[Music] Text "${query}" via Spotify → SoundCloud stream`);
          return rematch;
        }
        // Keep Spotify result so play can rematch via Track.resolve if needed.
        logger.info(`[Music] Text "${query}" via Spotify`);
        return resolved;
      }

      if (platform === 'scsearch') {
        const nonYoutube = resolved.tracks.filter((t: any) => !isYouTubeBackedTrack(t));
        const pick = nonYoutube[0] ?? resolved.tracks[0];
        if (pick) {
          logger.info(`[Music] Text "${query}" via scsearch`);
          return { ...resolved, tracks: [pick, ...resolved.tracks.filter((t: any) => t !== pick)] };
        }
      }

      const nonYoutube = resolved.tracks.filter((t: any) => !isYouTubeBackedTrack(t));
      if (nonYoutube.length) {
        logger.info(`[Music] Text "${query}" via ${platform}`);
        return { ...resolved, tracks: nonYoutube };
      }

      if (!youtubeFallback) youtubeFallback = resolved;
    } catch (err: any) {
      logger.warn(`[Music] ${platform} failed for "${query}": ${err?.message ?? err}`);
    }
  }

  return youtubeFallback ?? last;
}

async function resolveQuery(riffy: any, query: string, requester: any) {
  if (isPlainTextQuery(query) && !isYouTubeUrl(query) && !isSpotifyUrl(query)) {
    const textResolve = await resolvePlainTextQuery(riffy, query, requester);
    if (textResolve) return textResolve;
  }

  const identifier = canonicalMusicUrl(query);

  // Spotify links: never send the Spotify URL to LavaSrc when HTTP proxy is on —
  // LavaSrc hits api.spotify.com via WARP and gets 502. Meta → SC/YT only.
  if (isSpotifyUrl(identifier) || isSpotifyUrl(query)) {
    const metaFirst = await resolveSpotifyViaYoutubeSearch(riffy, identifier, requester);
    if (metaFirst) return metaFirst;

    logger.warn(`[Music] Spotify rematch failed for ${identifier} (no LavaSrc URL fallback)`);
    return { loadType: 'empty', tracks: [], playlistInfo: null, pluginInfo: {}, exception: null };
  }

  const primary = await riffy.resolve({ query: identifier, requester });

  if (isResolvableLoadType(primary.loadType) && primary.tracks?.length) {
    if (primary.tracks.some((t: any) => isYouTubeBackedTrack(t))) {
      const rematch = await rematchTrackViaSoundCloud(riffy, primary.tracks[0], requester);
      if (rematch) return rematch;
    }
    return primary;
  }

  if (isYouTubeUrl(query)) {
    const id = extractYouTubeVideoId(identifier);
    if (id) {
      for (const platform of ['ytmsearch', 'ytsearch'] as SearchPlatform[]) {
        const resolved = await resolveViaSearchPlatform(
          riffy,
          id,
          requester,
          platform,
          undefined,
          { allowYouTube: true },
        );
        if (resolved) {
          logger.info(`[Music] YouTube search fallback for video ${id}`);
          return resolved;
        }
      }
    }
  }

  return primary;
}

type EnqueueResult =
  | { ok: true; type: 'playlist'; count: number; name: string }
  | { ok: true; type: 'track'; title: string }
  | { ok: false; reason: 'empty' | 'spotify_api' | 'error' };

export type ResolveMusicResult =
  | { ok: true; resolve: any; query: string }
  | { ok: false; reason: 'empty' | 'spotify_api' | 'error' };

function classifyResolveFailure(query: string, loadType: string | null | undefined) {
  if (isYouTubeUrl(query)) {
    return 'empty' as const;
  }

  if (isSpotifyUrl(query) || loadType === 'error' || loadType === 'LOAD_FAILED') {
    return 'spotify_api' as const;
  }

  if (isPlainTextQuery(query) && LAVALINK_DEFAULT_SEARCH === 'spsearch') {
    return 'spotify_api' as const;
  }

  return 'empty' as const;
}

async function resolveSingleMusicQuery(
  riffy: any,
  rawQuery: string,
  requester: any,
): Promise<ResolveMusicResult> {
  const cleaned = sanitizeRawMusicQuery(rawQuery);
  const query = canonicalMusicUrl(normalizeMusicQuery(cleaned));
  if (!query) return { ok: false, reason: 'empty' };

  if (cleaned !== rawQuery.trim()) {
    logger.info(`[Music] Sanitized query for Lavalink: ${query}`);
  }

  let resolve;
  try {
    resolve = await resolveQuery(riffy, query, requester);
  } catch (err: any) {
    logger.error(`[Music] resolve failed for "${query}": ${err?.message ?? err}`);
    return { ok: false, reason: 'error' };
  }

  const { loadType, tracks } = resolve;

  if (!isResolvableLoadType(loadType) || !tracks?.length) {
    return { ok: false, reason: classifyResolveFailure(query, loadType) };
  }

  return { ok: true, resolve, query };
}

export async function resolveMusicQuery(
  riffy: any,
  rawQuery: string,
  requester: any,
): Promise<ResolveMusicResult> {
  const cleaned = sanitizeRawMusicQuery(rawQuery);
  const urls = extractMusicUrls(cleaned);

  if (urls.length > 1) {
    let lastFailure: ResolveMusicResult = { ok: false, reason: 'empty' };

    for (const url of urls) {
      const result = await resolveSingleMusicQuery(riffy, url, requester);
      if (result.ok) return result;
      lastFailure = result;
    }

    return lastFailure;
  }

  const single = urls[0] ?? canonicalMusicUrl(normalizeMusicQuery(cleaned));
  return resolveSingleMusicQuery(riffy, single, requester);
}

/** Resolve and enqueue every music URL found in one message. */
export async function resolveAllMusicQueries(
  riffy: any,
  rawQuery: string,
  requester: any,
): Promise<ResolveMusicResult[]> {
  const cleaned = sanitizeRawMusicQuery(rawQuery);
  const urls = extractMusicUrls(cleaned);
  const targets = urls.length > 0 ? urls : [canonicalMusicUrl(normalizeMusicQuery(cleaned))].filter(Boolean);

  const results: ResolveMusicResult[] = [];
  for (const target of targets) {
    results.push(await resolveSingleMusicQuery(riffy, target, requester));
  }

  return results;
}

export async function enqueueResolvedMusic(
  player: any,
  resolve: any,
  requester: any,
): Promise<EnqueueResult> {
  const { loadType, tracks, playlistInfo } = resolve;

  if (!isResolvableLoadType(loadType) || !tracks?.length) {
    return { ok: false, reason: 'empty' };
  }

  if (isPlaylistLoadType(loadType)) {
    for (const track of resolve.tracks) {
      track.info.requester = requester;
      player.queue.add(track);
    }

    return {
      ok: true,
      type: 'playlist',
      count: tracks.length,
      name: playlistInfo?.name ?? 'playlist',
    };
  }

  const track = tracks[0];
  track.info.requester = requester;
  player.queue.add(track);

  return { ok: true, type: 'track', title: track.info.title ?? 'Unknown' };
}

export async function enqueueMusicQuery(
  riffy: any,
  player: any,
  rawQuery: string,
  requester: any,
): Promise<EnqueueResult> {
  const resolved = await resolveMusicQuery(riffy, rawQuery, requester);
  if (!resolved.ok) return resolved;

  return enqueueResolvedMusic(player, resolved.resolve, requester);
}

/** Live search suggestions for /play autocomplete — Spotify catalog first (same as play). */
export async function searchMusicSuggestions(riffy: any, query: string, requester: any) {
  const normalized = normalizeMusicQuery(query);
  if (!normalized) return [];

  if (isMusicUrl(normalized)) {
    return resolveUrlMusicSuggestions(riffy, normalized, requester);
  }

  if (normalized.length < 2) return [];

  const platforms: SearchPlatform[] = orderedTextSearchPlatforms();

  for (const platform of platforms) {
    try {
      const resolve = await riffy.resolve({
        query: normalized,
        source: platform,
        requester,
      });
      const { loadType, tracks } = resolve;

      if (!isResolvableLoadType(loadType) || !tracks?.length) continue;

      return tracks.slice(0, 25).map((track: any) => {
        const title = track.info.title ?? 'Unknown';
        const author = track.info.author ? ` — ${track.info.author}` : '';
        const lengthMs = track.info.length ?? 0;
        const duration = lengthMs > 0 ? ` · ${formatDurationLabel(lengthMs)}` : '';
        const label = `${title}${author}${duration}`;
        return buildAutocompleteChoice(label, track.info.uri ?? title);
      });
    } catch {
      continue;
    }
  }

  return [];
}
