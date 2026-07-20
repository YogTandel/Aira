import { logger } from '@/utils/logger';
import { getEnrichedTrackInfo } from '@/music/spotifyApi';

/** Cleared VC topic — Discord keeps the last status until we PUT null. */
export const IDLE_VOICE_STATUS = null as string | null;
const lastStatusByChannel = new Map<string, string | null>();

export function formatVoiceStatus(title: string, artist?: string) {
  const base = artist?.trim() ? `${title} — ${artist}` : title;
  return base.slice(0, 500);
}

export async function setVoiceChannelStatus(
  client: any,
  channelId: string | null | undefined,
  status: string | null,
) {
  if (!channelId || !client?.rest) return;

  const normalized = status ? status.slice(0, 500) : null;
  if (
    lastStatusByChannel.has(channelId) &&
    lastStatusByChannel.get(channelId) === normalized
  ) {
    return;
  }

  try {
    await client.rest.put(`/channels/${channelId}/voice-status`, {
      body: { status: normalized },
    });
    lastStatusByChannel.set(channelId, normalized);
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    // Missing Access / Manage Channels — common; don't spam music logs.
    if (/missing access|missing permissions|50013|50001/i.test(msg)) return;
    logger.warn(`[Music] Could not set voice channel status (${channelId}): ${msg}`);
  }
}

export async function setPlayingVoiceStatus(client: any, player: any, track: any) {
  const channelId = player?.voiceChannel ?? player?._lastVoiceChannelId;
  if (channelId) player._lastVoiceChannelId = channelId;

  const info = getEnrichedTrackInfo(track);
  const title = info?.title ?? track?.info?.title ?? 'Unknown Track';
  const artist = info?.author ?? track?.info?.author;
  await setVoiceChannelStatus(client, channelId, formatVoiceStatus(title, artist));
}

/** Clear the song title from the voice channel (must run before player.destroy / leave). */
export async function setIdleVoiceStatus(client: any, player: any) {
  const channelId = player?.voiceChannel ?? player?._lastVoiceChannelId;
  if (channelId) player._lastVoiceChannelId = channelId;
  await setVoiceChannelStatus(client, channelId, null);
}

/** Clear status by channel id when the player is already gone. */
export async function clearVoiceChannelStatus(client: any, channelId: string | null | undefined) {
  await setVoiceChannelStatus(client, channelId, null);
}
