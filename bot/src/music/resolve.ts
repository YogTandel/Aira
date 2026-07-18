import { LAVALINK_DEFAULT_SEARCH } from '@/config/lavalink';
import {
  extractSpotifyTrackId,
  fetchDeezerTrackUrlByIsrc,
  fetchSongLinkPlaybackUrls,
  fetchSpotifyTrackMeta,
  type SpotifyTrackMeta,
} from '@/music/spotifyApi';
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

/**
 * NodeLink: Spotify catalog first (mirrors to YouTube), then YouTube Music / YouTube.
 * SoundCloud last — SC often returns covers instead of the official track.
 */
const TEXT_SEARCH_PLATFORMS: SearchPlatform[] = ['spsearch', 'ytmsearch', 'ytsearch', 'scsearch'];

type SearchPlatform = 'spsearch' | 'ytmsearch' | 'ytsearch' | 'scsearch';

const COVERISH_TITLE =
  /\b(cover|covers|acoustic|karaoke|tribute|nightcore|sped ?up|slowed|reverb|8d audio|bootleg|mashup)\b/i;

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

/** Keep playable stream; attach Spotify catalog display (title/art/length) without mutating readonly info. */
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
    ...(from.spotifyMeta?.spotifyUrl ? { spotifyUrl: from.spotifyMeta.spotifyUrl } : {}),
    ...(from.spotifyMeta?.id ? { id: from.spotifyMeta.id } : {}),
  };

  return onto;
}

function attachSpotifyCatalog(track: any, meta: SpotifyTrackMeta) {
  const spotifyUrl = meta.url ?? `https://open.spotify.com/track/${meta.id}`;
  adoptDisplayMeta(
    {
      info: {
        title: meta.title,
        author: meta.artist,
        artworkUrl: meta.thumbnail,
        thumbnail: meta.thumbnail,
        length: meta.durationMs,
      },
      spotifyMeta: {
        spotifyUrl,
        id: meta.id,
        album: meta.album,
        length: meta.durationMs,
      },
    },
    track,
  );
  if (track?.info && spotifyUrl) {
    try {
      track.info.uri = spotifyUrl;
    } catch {
      // ignore frozen info
    }
  }
  return track;
}

/** True when the playable stream length is close to the Spotify catalog length. */
function streamMatchesCatalog(track: any, expectedMs: number, maxDiffMs = 5_000) {
  if (expectedMs <= 0) return true;
  // Live / unknown-length streams cannot prove they are this Spotify recording.
  if (track?.info?.isStream) return false;
  const stream = trackLengthMs(track);
  if (stream <= 0) return false;
  return Math.abs(stream - expectedMs) <= maxDiffMs;
}

function versionMismatchPenalty(trackTitle: string, expectedTitle: string) {
  const title = trackTitle.toLowerCase();
  const expected = expectedTitle.toLowerCase();
  const tags = ['live', 'acoustic', 'remix', 'radio edit', 'demo', 'karaoke', 'instrumental', 'cover'];
  let penalty = 0;
  for (const tag of tags) {
    const inTrack = title.includes(tag);
    const inExpected = expected.includes(tag);
    if (inTrack && !inExpected) penalty += 80;
    if (!inTrack && inExpected) penalty += 40;
  }
  return penalty;
}

export function isSpotifyUrl(query: string) {
  return SPOTIFY_URL.test(query) || SPOTIFY_SHORT.test(query) || SPOTIFY_URI.test(query);
}

/** Spotify playlist or album URL (not a single track). */
export function isSpotifyCollectionUrl(query: string) {
  if (!isSpotifyUrl(query)) return false;
  if (extractSpotifyTrackId(query)) return false;
  return /\/(album|playlist)\//i.test(query) || /^spotify:(album|playlist):/i.test(query);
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

    try {
      const parsed = new URL(clean.startsWith('http') ? clean : `https://${clean}`);
      const match = parsed.pathname.match(/\/(album|playlist)\/([A-Za-z0-9]{22})/i);
      if (match) {
        return `https://open.spotify.com/${match[1].toLowerCase()}/${match[2]}`;
      }
    } catch {
      // keep clean
    }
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

type RematchHints = {
  expectedMs?: number;
  expectedArtist?: string;
  expectedTitle?: string;
  expectedAlbum?: string;
};

function normalizeMatchText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Prefer official-length + artist matches; reject covers of the wrong artist. */
function scoreRematchCandidate(track: any, hints: RematchHints = {}) {
  let score = 0;
  const length = trackLengthMs(track);
  const title = String(track?.info?.title ?? '');
  const author = String(track?.info?.author ?? '');
  const titleNorm = normalizeMatchText(title);
  const authorNorm = normalizeMatchText(author);
  const expectedMs = hints.expectedMs ?? 0;
  const expectedArtist = normalizeMatchText(hints.expectedArtist ?? '');
  const expectedTitle = normalizeMatchText(hints.expectedTitle ?? '');

  if (expectedMs > 0 && length > 0) {
    const diff = Math.abs(length - expectedMs);
    const ratio = length / expectedMs;
    if (diff <= 2_000) score += 140;
    else if (diff <= 5_000) score += 100;
    else if (diff <= 8_000) score += 50;
    else if (diff <= 15_000) score += 10;
    else if (ratio >= 1.5 || length - expectedMs >= 90_000) score -= 100;
    else score -= 40;
  } else if (expectedMs > 0 && length <= 0) {
    score -= 60;
  }

  if (expectedTitle && titleNorm.includes(expectedTitle)) score += 35;
  else if (expectedTitle) {
    const titleWords = expectedTitle.split(' ').filter((w) => w.length > 2);
    const hit = titleWords.filter((w) => titleNorm.includes(w)).length;
    if (titleWords.length && hit / titleWords.length >= 0.7) score += 20;
  }

  score -= versionMismatchPenalty(title, hints.expectedTitle ?? '');

  const expectedAlbum = normalizeMatchText(hints.expectedAlbum ?? '');
  if (expectedAlbum && (titleNorm.includes(expectedAlbum) || authorNorm.includes(expectedAlbum))) {
    score += 25;
  }

  if (expectedArtist) {
    if (authorNorm.includes(expectedArtist) || titleNorm.includes(expectedArtist)) score += 70;
    else score -= 55;
  }

  // YouTube Music / official uploads beat random SoundCloud covers.
  if (isYouTubeBackedTrack(track)) score += 18;
  else if (isSoundCloudTrack(track)) score -= 10;

  if (/\b(official audio|official music video|lyrics|topic)\b/i.test(title)) score += 18;
  if (/\btopic\b/i.test(author) || /\bvevo\b/i.test(author)) score += 25;
  if (COVERISH_TITLE.test(title)) {
    score -= 70;
    if (expectedArtist && !authorNorm.includes(expectedArtist) && !titleNorm.includes(expectedArtist)) {
      score -= 90;
    }
  }
  if (/\b(mix|playlist|compilation|medley|hours?)\b/i.test(title)) score -= 40;

  return score;
}

function pickBestRematchTrack(
  tracks: any[],
  hints: RematchHints = {},
  options?: { allowYouTube?: boolean; minScore?: number },
) {
  const pool = options?.allowYouTube
    ? tracks
    : tracks.filter((t) => !isYouTubeBackedTrack(t));
  const candidates = pool.length ? pool : options?.allowYouTube ? tracks : [];
  if (!candidates.length) return null;

  let best = candidates[0];
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const track of candidates.slice(0, 12)) {
    const score = scoreRematchCandidate(track, hints);
    if (score > bestScore) {
      bestScore = score;
      best = track;
    }
  }

  const minScore = options?.minScore ?? (hints.expectedArtist ? 25 : -20);
  if (bestScore < minScore) return null;
  return best;
}

function rematchHintsFromDisplay(displayFrom?: any): RematchHints {
  return {
    expectedMs: expectedLengthFromDisplay(displayFrom),
    expectedArtist: String(displayFrom?.info?.author ?? displayFrom?.spotifyMeta?.author ?? '').trim(),
    expectedTitle: String(displayFrom?.info?.title ?? displayFrom?.spotifyMeta?.title ?? '').trim(),
    expectedAlbum: String(displayFrom?.info?.album ?? displayFrom?.spotifyMeta?.album ?? '').trim(),
  };
}

async function resolveViaSearchPlatform(
  riffy: any,
  query: string,
  requester: any,
  platform: SearchPlatform,
  displayFrom?: any,
  options?: { allowYouTube?: boolean; minScore?: number },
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

    const hints = rematchHintsFromDisplay(displayFrom);
    // SoundCloud needs a strong artist/title match — covers win otherwise.
    const minScore =
      options?.minScore ??
      (platform === 'scsearch' ? 40 : platform === 'ytmsearch' ? 15 : 10);
    const pick = pickBestRematchTrack(resolved.tracks, hints, {
      allowYouTube: options?.allowYouTube ?? platform !== 'scsearch',
      minScore,
    });
    if (!pick) return null;
    if (!(options?.allowYouTube ?? platform !== 'scsearch') && isYouTubeBackedTrack(pick)) {
      return null;
    }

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

/** Rematch Spotify metadata → YouTube Music / YouTube first, SoundCloud last. */
async function rematchSearchQueries(
  riffy: any,
  requester: any,
  metaTrack: any,
  searchQueries: string[],
  label: string,
) {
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

  for (const searchQuery of searchQueries) {
    const sc = await resolveViaSearchPlatform(
      riffy,
      searchQuery,
      requester,
      'scsearch',
      metaTrack,
      { allowYouTube: false, minScore: 50 },
    );
    if (sc) {
      logger.info(`[Music] Spotify → scsearch fallback (${label}): ${searchQuery}`);
      return sc;
    }
  }

  return null;
}

/**
 * Spotify URL → THIS recording only (different Spotify links = different versions).
 * Prefer Deezer (ISRC / song.link) over YouTube title search, which often picks another cut.
 * @param options.preferStableStream Prefer Deezer/SoundCloud and avoid YouTube MP4 (playlists).
 */
async function resolveSpotifyViaYoutubeSearch(
  riffy: any,
  query: string,
  requester: any,
  options?: { preferStableStream?: boolean },
) {
  const trackId = extractSpotifyTrackId(query);
  if (!trackId) {
    logger.warn(`[Music] No Spotify track id in: ${query}`);
    return null;
  }

  const preferStable = Boolean(options?.preferStableStream);
  const spotifyUrl = `https://open.spotify.com/track/${trackId}`;
  const meta = await fetchSpotifyTrackMeta(trackId);
  if (!meta) {
    logger.warn(
      `[Music] Spotify meta failed for ${trackId} (Web API + song.link + oEmbed)`,
    );
  }

  const metaTrack = meta
    ? {
        info: {
          title: meta.title,
          author: meta.artist,
          album: meta.album,
          artworkUrl: meta.thumbnail,
          thumbnail: meta.thumbnail,
          length: meta.durationMs,
        },
        spotifyMeta: {
          id: meta.id,
          spotifyUrl: meta.url ?? spotifyUrl,
          length: meta.durationMs,
          album: meta.album,
        },
      }
    : null;

  const acceptResolved = (resolved: any, label: string, maxDiffMs = 5_000) => {
    if (!isResolvableLoadType(resolved?.loadType) || !resolved.tracks?.length) return null;
    const track = resolved.tracks[0];
    if (meta?.title) {
      const penalty = versionMismatchPenalty(String(track.info?.title ?? ''), meta.title);
      if (penalty >= 80) {
        logger.warn(`[Music] Reject ${label}: version tags differ from Spotify title`);
        return null;
      }
    }
    if (meta && !streamMatchesCatalog(track, meta.durationMs, maxDiffMs)) {
      logger.warn(
        `[Music] Reject ${label}: stream ${formatDurationLabel(trackLengthMs(track))} ≠ Spotify ${formatDurationLabel(meta.durationMs)}`,
      );
      return null;
    }
    if (meta) attachSpotifyCatalog(track, meta);
    logger.info(
      `[Music] Spotify → ${label}: ${meta?.artist ?? ''} - ${meta?.title ?? track.info?.title ?? trackId}`,
    );
    return resolved;
  };

  const tryUrl = async (url: string | null | undefined, label: string, maxDiffMs?: number) => {
    if (!url) return null;
    try {
      const resolved = (await riffy.resolve({ query: url, requester })) as any;
      return acceptResolved(resolved, label, maxDiffMs);
    } catch (err: any) {
      logger.warn(`[Music] ${label} resolve failed: ${err?.message ?? err}`);
      return null;
    }
  };

  // 1) Exact recording via Deezer (ISRC / song.link) — not a YouTube “same title” guess
  const songLink = await fetchSongLinkPlaybackUrls(trackId);
  const deezerFromIsrc = meta?.isrc ? await fetchDeezerTrackUrlByIsrc(meta.isrc) : null;

  for (const [url, label] of [
    [songLink?.deezerUrl, 'song.link Deezer'],
    [deezerFromIsrc, 'Deezer ISRC'],
  ] as const) {
    const ok = await tryUrl(url, label, 8_000);
    if (ok) return ok;
  }

  // Explicit Deezer search by ISRC when NodeLink supports dzsearch
  if (meta?.isrc) {
    try {
      const dz = (await riffy.resolve({
        query: `isrc:${meta.isrc.replace(/[^A-Za-z0-9]/g, '')}`,
        source: 'dzsearch',
        requester,
      })) as any;
      const ok = acceptResolved(dz, 'dzsearch ISRC', 8_000);
      if (ok) return ok;
    } catch (err: any) {
      logger.warn(`[Music] dzsearch ISRC failed: ${err?.message ?? err}`);
    }
  }

  const searchQueries = meta
    ? [
        meta.album ? `${meta.artist} - ${meta.title} ${meta.album}` : '',
        `${meta.artist} - ${meta.title}`,
        `${meta.artist} ${meta.title} official audio`,
        `${meta.artist} ${meta.title}`,
      ].filter((q, i, arr) => q && arr.indexOf(q) === i)
    : [];

  // Playlist mode: SoundCloud before YouTube — YouTube MP4 streams stick on NodeLink.
  if (preferStable && metaTrack && searchQueries.length) {
    for (const searchQuery of searchQueries) {
      const sc = await resolveViaSearchPlatform(
        riffy,
        searchQuery,
        requester,
        'scsearch',
        metaTrack,
        { allowYouTube: false, minScore: 40 },
      );
      if (sc) {
        const ok = acceptResolved(sc, 'scsearch (stable)', 8_000);
        if (ok) return ok;
      }
    }
  }

  if (!preferStable) {
    // 2) song.link YouTube Music / YouTube for THIS Spotify id
    for (const [url, label] of [
      [songLink?.youtubeMusicUrl, 'song.link ytm'],
      [songLink?.youtubeUrl, 'song.link yt'],
      [songLink?.appleMusicUrl, 'song.link Apple Music'],
    ] as const) {
      const ok = await tryUrl(url, label, 5_000);
      if (ok) return ok;
    }

    // 3) NodeLink Spotify URL — only if duration matches THIS track id
    {
      const ok = await tryUrl(spotifyUrl, 'NodeLink Spotify', 5_000);
      if (ok) return ok;
    }
  }

  // 4) Search rematch
  if (metaTrack && searchQueries.length) {
    if (preferStable) {
      // ytm last — still better than raw NodeLink Spotify MP4 mirror
      for (const searchQuery of searchQueries) {
        for (const platform of ['ytmsearch', 'ytsearch'] as SearchPlatform[]) {
          const yt = await resolveViaSearchPlatform(
            riffy,
            searchQuery,
            requester,
            platform,
            metaTrack,
            { allowYouTube: true, minScore: 15 },
          );
          if (yt) {
            const ok = acceptResolved(yt, `${platform} (playlist)`, 5_000);
            if (ok) return ok;
          }
        }
      }
    } else {
      const rematched = await rematchSearchQueries(
        riffy,
        requester,
        metaTrack,
        searchQueries,
        'meta',
      );
      if (rematched?.tracks?.[0]) {
        const ok = acceptResolved(rematched, 'ytm/yt rematch', 5_000);
        if (ok) return ok;
      }
    }
  }

  // Last resort for playlists: NodeLink Spotify / song.link YT
  if (preferStable) {
    for (const [url, label] of [
      [songLink?.youtubeMusicUrl, 'song.link ytm'],
      [songLink?.appleMusicUrl, 'song.link Apple Music'],
      [spotifyUrl, 'NodeLink Spotify'],
    ] as const) {
      const ok = await tryUrl(url, label, 5_000);
      if (ok) return ok;
    }
  }

  logger.warn(`[Music] Spotify track ${trackId} had no version-matched stream`);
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

/** Spotify first, then YouTube Music / YouTube, SoundCloud last. */
function orderedTextSearchPlatforms(): SearchPlatform[] {
  if (LAVALINK_DEFAULT_SEARCH === 'spsearch') return TEXT_SEARCH_PLATFORMS;
  const rest = TEXT_SEARCH_PLATFORMS.filter((p) => p !== LAVALINK_DEFAULT_SEARCH);
  if (LAVALINK_DEFAULT_SEARCH === 'scsearch') {
    return ['spsearch', 'ytmsearch', 'ytsearch', 'scsearch'];
  }
  return ['spsearch', LAVALINK_DEFAULT_SEARCH, ...rest.filter((p) => p !== 'spsearch')];
}

async function resolvePlainTextQuery(riffy: any, query: string, requester: any) {
  let youtubeFallback: any = null;
  let last: any = null;
  // NodeLink: Spotify catalog mirrors to YouTube — do not force SoundCloud rematch.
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
        logger.info(`[Music] Text "${query}" via Spotify (NodeLink → YouTube mirror)`);
        return resolved;
      }

      if (platform === 'ytmsearch' || platform === 'ytsearch') {
        logger.info(`[Music] Text "${query}" via ${platform}`);
        return resolved;
      }

      if (platform === 'scsearch') {
        const pick = pickBestRematchTrack(resolved.tracks, { expectedTitle: query }, {
          allowYouTube: false,
          minScore: 0,
        });
        if (pick) {
          logger.info(`[Music] Text "${query}" via scsearch`);
          return { ...resolved, tracks: [pick, ...resolved.tracks.filter((t: any) => t !== pick)] };
        }
      }

      if (!youtubeFallback) youtubeFallback = resolved;
    } catch (err: any) {
      logger.warn(`[Music] ${platform} failed for "${query}": ${err?.message ?? err}`);
    }
  }

  return youtubeFallback ?? last;
}

function spotifyTrackUrlFromLoadedTrack(track: any): string | null {
  const uri = String(track?.info?.uri ?? '');
  const identifier = String(track?.info?.identifier ?? '');
  const source = trackSourceName(track);

  const id =
    extractSpotifyTrackId(uri) ||
    extractSpotifyTrackId(identifier) ||
    (source === 'spotify' && /^[A-Za-z0-9]{22}$/.test(identifier) ? identifier : null);

  if (id) return `https://open.spotify.com/track/${id}`;
  if (isSpotifyUrl(uri)) return uri;
  return null;
}

function isLikelyPlayableNonSpotify(track: any) {
  if (!track) return false;
  if (isYouTubeBackedTrack(track) || isSoundCloudTrack(track)) return true;
  const source = trackSourceName(track);
  return source === 'deezer' || source === 'http' || source === 'local' || source === 'bandcamp';
}

/** Fast catalog load only — rematch streams via rematchSpotifyLoadedTrack / progressive loader. */
export async function resolveSpotifyPlaylistCatalog(
  riffy: any,
  identifier: string,
  requester: any,
) {
  const collection = (await riffy.resolve({
    query: canonicalMusicUrl(identifier),
    requester,
  })) as any;

  if (!isResolvableLoadType(collection?.loadType) || !collection?.tracks?.length) {
    logger.warn(
      `[Music] Spotify collection empty for ${identifier} (loadType=${collection?.loadType ?? 'null'})`,
    );
    return null;
  }

  const name = collection.playlistInfo?.name ?? 'Playlist';
  logger.info(
    `[Music] Spotify playlist catalog "${name}" (${collection.tracks.length} tracks)`,
  );

  return {
    ...collection,
    loadType: 'playlist' as const,
    playlistInfo: collection.playlistInfo ?? { name },
  };
}

/** Rematch one playlist track to a playable stream (Deezer / SC first — avoid YT MP4). */
export async function rematchSpotifyLoadedTrack(
  riffy: any,
  track: any,
  requester: any,
  index = 0,
) {
  const url = spotifyTrackUrlFromLoadedTrack(track);
  if (!url) {
    // Already a non-Spotify stream with no Spotify id — keep if playable.
    return isLikelyPlayableNonSpotify(track) ? track : null;
  }

  try {
    const resolved = await resolveSpotifyViaYoutubeSearch(riffy, url, requester, {
      preferStableStream: true,
    });
    const pick = resolved?.tracks?.[0];
    if (pick) return pick;
  } catch (err: any) {
    logger.warn(`[Music] Playlist track rematch failed (#${index + 1}): ${err?.message ?? err}`);
  }

  return null;
}

/** Resolve a Spotify track URL for playlist loading (stable stream preference). */
export async function resolveSpotifyTrackForPlaylist(
  riffy: any,
  trackUrl: string,
  requester: any,
) {
  return resolveSpotifyViaYoutubeSearch(riffy, trackUrl, requester, {
    preferStableStream: true,
  });
}

/** Rematch a stuck/failed playing track once (used by trackStuck recovery). */
export async function rematchStuckTrack(riffy: any, track: any, requester: any) {
  if (!track || track._rematchAttempted) return null;
  track._rematchAttempted = true;

  const url =
    spotifyTrackUrlFromLoadedTrack(track) ||
    (isSpotifyUrl(String(track?.info?.uri ?? '')) ? String(track.info.uri) : null);

  if (url) {
    const resolved = await resolveSpotifyViaYoutubeSearch(riffy, url, requester, {
      preferStableStream: true,
    });
    if (resolved?.tracks?.[0]) return resolved.tracks[0];
  }

  // Title search fallback when Spotify id is missing (YouTube MP4 stuck).
  const title = String(track?.info?.title ?? '').trim();
  const author = String(track?.info?.author ?? '').trim();
  if (!title) return null;

  const query = author ? `${author} - ${title}` : title;
  for (const platform of ['ytmsearch', 'scsearch', 'ytsearch'] as SearchPlatform[]) {
    const resolved = await resolveViaSearchPlatform(riffy, query, requester, platform, track, {
      allowYouTube: platform !== 'scsearch',
      minScore: platform === 'scsearch' ? 40 : 10,
    });
    if (resolved?.tracks?.[0]) return resolved.tracks[0];
  }

  return null;
}

async function resolveQuery(riffy: any, query: string, requester: any) {
  if (isPlainTextQuery(query) && !isYouTubeUrl(query) && !isSpotifyUrl(query)) {
    const textResolve = await resolvePlainTextQuery(riffy, query, requester);
    if (textResolve) return textResolve;
  }

  const identifier = canonicalMusicUrl(query);

  // Spotify links → NodeLink Spotify (YouTube mirror), then ytmsearch — not SoundCloud covers.
  if (isSpotifyUrl(identifier) || isSpotifyUrl(query)) {
    if (isSpotifyCollectionUrl(identifier) || isSpotifyCollectionUrl(query)) {
      try {
        // Catalog only — playMusic uses progressive rematch with spacing.
        const collection = await resolveSpotifyPlaylistCatalog(riffy, identifier, requester);
        if (collection) return collection;
      } catch (err: any) {
        logger.warn(`[Music] Spotify collection resolve failed: ${err?.message ?? err}`);
      }
      return { loadType: 'empty', tracks: [], playlistInfo: null, pluginInfo: {}, exception: null };
    }

    const metaFirst = await resolveSpotifyViaYoutubeSearch(riffy, identifier, requester);
    if (metaFirst) return metaFirst;

    logger.warn(`[Music] Spotify rematch failed for ${identifier}`);
    return { loadType: 'empty', tracks: [], playlistInfo: null, pluginInfo: {}, exception: null };
  }

  const primary = await riffy.resolve({ query: identifier, requester });

  if (isResolvableLoadType(primary.loadType) && primary.tracks?.length) {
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
  | { ok: false; reason: 'empty' | 'spotify_api' | 'spotify_playlist' | 'error' };

export type ResolveMusicResult =
  | { ok: true; resolve: any; query: string }
  | { ok: false; reason: 'empty' | 'spotify_api' | 'spotify_playlist' | 'error' };

function classifyResolveFailure(query: string, loadType: string | null | undefined) {
  if (isYouTubeUrl(query)) {
    return 'empty' as const;
  }

  if (isSpotifyCollectionUrl(query)) {
    return 'spotify_playlist' as const;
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
