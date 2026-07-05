import { logger } from '@/utils/logger';
import { getEnrichedTrackInfo } from '@/music/spotifyApi';

export const IDLE_VOICE_STATUS = 'Use /play to play music';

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

  try {
    await client.rest.put(`/channels/${channelId}/voice-status`, {
      body: { status: status ? status.slice(0, 500) : null },
    });
  } catch (err: any) {
    logger.warn(
      `[Music] Could not set voice channel status (${channelId}): ${err?.message ?? err}`,
    );
  }
}

export async function setPlayingVoiceStatus(client: any, player: any, track: any) {
  const info = getEnrichedTrackInfo(track);
  const title = info?.title ?? track?.info?.title ?? 'Unknown Track';
  const artist = info?.author ?? track?.info?.author;
  await setVoiceChannelStatus(client, player?.voiceChannel, formatVoiceStatus(title, artist));
}

export async function setIdleVoiceStatus(client: any, player: any) {
  await setVoiceChannelStatus(client, player?.voiceChannel, IDLE_VOICE_STATUS);
}
