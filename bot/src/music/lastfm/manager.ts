import { getEnrichedTrackInfo } from '@/music/spotifyApi';
import { getLastFmLink, setLastFmEnabled } from '@/music/lastfm/db';
import { isLastFmConfigured, scrobbleTrack, updateNowPlaying, type LastFmTrackInfo } from '@/music/lastfm/client';
import { logger } from '@/utils/logger';

const MIN_TRACK_MS = 30_000; // Last.fm ignores scrobbles for tracks shorter than this
const MAX_THRESHOLD_MS = 4 * 60_000; // scrobble once half the track (capped at 4min) has played

interface Listener {
  userId: string;
  sessionKey: string;
  startedAt: number;
  scrobbled: boolean;
}

interface GuildSession {
  track: LastFmTrackInfo;
  durationMs: number;
  listeners: Map<string, Listener>;
}

const sessions = new Map<string, GuildSession>();

function scrobbleThresholdMs(durationMs: number): number {
  return Math.min(durationMs / 2, MAX_THRESHOLD_MS);
}

async function finalizeListener(listener: Listener, session: GuildSession) {
  if (listener.scrobbled) return;
  const elapsed = Date.now() - listener.startedAt;
  if (elapsed < scrobbleThresholdMs(session.durationMs)) return;

  listener.scrobbled = true;
  try {
    await scrobbleTrack(listener.sessionKey, session.track, Math.floor(listener.startedAt / 1000));
  } catch (err) {
    // Invalid/expired session — silently disable so we stop hammering the API.
    if ((err as any)?.code === 9) {
      await setLastFmEnabled(listener.userId, false).catch(() => null);
    }
    logger.warn(`[Last.fm] scrobble failed for ${listener.userId}: ${(err as Error).message}`);
  }
}

function getVoiceMembers(client: any, guildId: string, voiceChannelId: string | undefined): string[] {
  if (!voiceChannelId) return [];
  const guild = client.guilds?.cache?.get(guildId);
  const states = guild?.voiceStates?.cache;
  if (!states?.filter) return [];

  return states
    .filter((vs: any) => vs.channelId === voiceChannelId && vs.id !== client.user?.id && !vs.member?.user?.bot)
    .map((vs: any) => vs.id);
}

/** Call on Riffy `trackStart` — sets "now playing" for every eligible listener in the VC. */
export async function handleLastfmTrackStart(client: any, player: any, track: any): Promise<void> {
  if (!isLastFmConfigured()) return;

  // Defensive: finalize a leftover session (e.g. missed trackEnd) before starting a new one.
  await handleLastfmTrackEnd(player.guildId);

  const info = getEnrichedTrackInfo(track);
  const durationMs = info.length ?? 0;
  if (!info.title || !info.author || durationMs < MIN_TRACK_MS) return;

  const trackInfo: LastFmTrackInfo = {
    artist: info.author,
    track: info.title,
    album: (track?.info?.albumName as string | undefined) ?? null,
    durationSec: Math.floor(durationMs / 1000),
  };

  const session: GuildSession = { track: trackInfo, durationMs, listeners: new Map() };
  sessions.set(player.guildId, session);

  const memberIds = getVoiceMembers(client, player.guildId, player.voiceChannel);
  const now = Date.now();

  await Promise.all(
    memberIds.map(async (userId) => {
      const link = await getLastFmLink(userId).catch(() => null);
      if (!link?.enabled || !link.sessionKey) return;

      session.listeners.set(userId, {
        userId,
        sessionKey: link.sessionKey,
        startedAt: now,
        scrobbled: false,
      });

      await updateNowPlaying(link.sessionKey, trackInfo).catch((err) => {
        logger.warn(`[Last.fm] now-playing failed for ${userId}: ${(err as Error).message}`);
      });
    }),
  );
}

/** Call on Riffy `trackEnd` / `queueEnd` — scrobbles anyone past the half-track threshold. */
export async function handleLastfmTrackEnd(guildId: string): Promise<void> {
  const session = sessions.get(guildId);
  if (!session) return;
  sessions.delete(guildId);

  await Promise.all(
    Array.from(session.listeners.values()).map((listener) => finalizeListener(listener, session)),
  );
}

/** Call when a listener leaves the bot's VC mid-track — scrobbles just that user if eligible. */
export async function handleLastfmListenerLeave(guildId: string, userId: string): Promise<void> {
  const session = sessions.get(guildId);
  const listener = session?.listeners.get(userId);
  if (!session || !listener) return;

  await finalizeListener(listener, session);
  session.listeners.delete(userId);
}

/** Call when a new user joins the bot's VC mid-track — starts now-playing for them. */
export async function handleLastfmListenerJoin(guildId: string, userId: string): Promise<void> {
  const session = sessions.get(guildId);
  if (!session || session.listeners.has(userId)) return;

  const link = await getLastFmLink(userId).catch(() => null);
  if (!link?.enabled || !link.sessionKey) return;

  session.listeners.set(userId, {
    userId,
    sessionKey: link.sessionKey,
    startedAt: Date.now(),
    scrobbled: false,
  });

  await updateNowPlaying(link.sessionKey, session.track).catch(() => null);
}

export function clearLastfmSession(guildId: string): void {
  sessions.delete(guildId);
}
