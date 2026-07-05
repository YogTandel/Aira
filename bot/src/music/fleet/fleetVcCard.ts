import { buildFleetControlRows } from '@/music/fleet/buildFleetControls';
import { buildFleetVcCardPayload } from '@/music/fleet/renderFleetCard';
import { isFleetMode, isManagerBot, isWorkerBot, getWorkerId } from '@/config/botRole';
import type { WorkerId } from '@/music/fleet/types';
import {
  cacheMusicard,
  getCachedMusicard,
  resolveMusicardBuffer,
} from '@/music/nowPlayingCard';
import { getMusicSettings } from '@/music/db/musicDb';
import { logger } from '@/utils/logger';

export async function resolveVoiceTextChannel(client: any, guild: any, voiceChannelId?: string | null) {
  if (!voiceChannelId) return null;

  const channel =
    guild.channels.cache.get(voiceChannelId) ??
    (await client.channels.fetch(voiceChannelId).catch(() => null));

  if (!channel) return null;
  if (typeof channel.isSendable === 'function' && channel.isSendable()) return channel;
  if (typeof channel.isTextBased === 'function' && channel.isTextBased()) return channel;
  return null;
}

function resolveWorkerId(player: any, workerId?: WorkerId): WorkerId | null {
  if (workerId) return workerId;
  if (isWorkerBot()) return getWorkerId();
  if (isManagerBot()) return '0';
  return null;
}

/** Post or refresh the now-playing card in the voice channel's text chat. */
export async function syncFleetVoiceChannelCard(
  client: any,
  guildId: string,
  player: any,
  workerId?: WorkerId,
  options?: { refreshImage?: boolean },
) {
  if (!isFleetMode() && !isWorkerBot()) return false;
  if (!player?.voiceChannel) return false;

  const slotId = resolveWorkerId(player, workerId);
  if (!slotId) return false;

  const guild = client.guilds.cache.get(guildId);
  if (!guild) return false;

  const settings = await getMusicSettings(guildId);
  const channel = await resolveVoiceTextChannel(client, guild, player.voiceChannel);
  if (!channel) return false;

  if (settings.panelChannelId && channel.id === settings.panelChannelId) return false;

  const payload = await buildFleetVcCardPayload(client, guildId, slotId, player);
  if (!payload) return false;

  try {
    if (player.vcMessage?.channelId === channel.id) {
      if (options?.refreshImage === false) {
        await player.vcMessage.edit({ components: payload.components });
        return true;
      }

      await player.vcMessage.edit({
        files: payload.files,
        components: payload.components,
      });
      if (payload.files?.[0]?.attachment) {
        cacheMusicard(player.vcMessage.id, payload.files[0].attachment as Buffer);
      }
      return true;
    }

    const previousMessage = player.vcMessage;
    player.vcMessage = await channel.send(payload);

    if (payload.files?.[0]?.attachment) {
      cacheMusicard(player.vcMessage.id, payload.files[0].attachment as Buffer);
    }

    if (previousMessage && previousMessage.id !== player.vcMessage.id) {
      await endFleetVoiceChannelCard(player, slotId, previousMessage).catch(() => null);
    }

    return true;
  } catch (err) {
    logger.error('[Fleet] VC card sync error:', err);
    return false;
  }
}

export async function endFleetVoiceChannelCard(
  player: any,
  workerId: WorkerId,
  message = player?.vcMessage,
) {
  if (!message) return false;

  const musicard =
    getCachedMusicard(message.id) ?? resolveMusicardBuffer(player, message) ?? undefined;

  const emptyState = {
    paused: false,
    volume: 100,
    loop: 'none' as const,
    isAutoplay: false,
    activeFilter: null,
  };

  await message
    .edit({
      ...(musicard ? { files: [{ attachment: musicard, name: 'nowplaying.png' }] } : {}),
      components: buildFleetControlRows(workerId, emptyState, true),
    })
    .catch(() => null);

  if (player?.vcMessage?.id === message.id) {
    player.vcMessage = null;
  }

  return true;
}
