import { buildFleetVcCardPayload } from '@/music/fleet/renderFleetCard';
import { isFleetMode, isManagerBot, isWorkerBot, getWorkerId } from '@/config/botRole';
import type { WorkerId } from '@/music/fleet/types';
import { cacheMusicard } from '@/music/nowPlayingCard';
import { getMusicSettings } from '@/music/db/musicDb';
import {
  buildMusicardV2ControlsOnly,
  buildMusicardV2StripControls,
  musicardFileNamesFromMessage,
  MUSICARD_FILENAME,
  type MusicardActionRows,
} from '@/music/ui/buildMusicardV2';
import { logger } from '@/utils/logger';

export async function resolveVoiceTextChannel(
  client: any,
  guild: any,
  voiceChannelId?: string | null,
) {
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

function isPlayerActivelyPlaying(player: any) {
  return Boolean(player?.current && (player.playing || player.paused));
}

export function markFleetVcCardFinalized(player: any) {
  if (player) player._vcCardFinalized = true;
}

export function markFleetVcCardActive(player: any) {
  if (player) player._vcCardFinalized = false;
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
  if (player._vcCardFinalized) return false;

  const slotId = resolveWorkerId(player, workerId);
  if (!slotId) return false;

  if (!isPlayerActivelyPlaying(player)) {
    if (player.vcMessage) {
      await endFleetVoiceChannelCard(player, slotId);
    }
    return false;
  }

  const guild = client.guilds.cache.get(guildId);
  if (!guild) return false;

  const settings = await getMusicSettings(guildId);
  const channel = await resolveVoiceTextChannel(client, guild, player.voiceChannel);
  if (!channel) return false;

  if (settings.panelChannelId && channel.id === settings.panelChannelId) return false;

  const payload = await buildFleetVcCardPayload(client, guildId, slotId, player);
  if (!payload) {
    if (player.vcMessage) {
      await endFleetVoiceChannelCard(player, slotId);
    }
    return false;
  }

  try {
    if (player.vcMessage?.channelId === channel.id) {
      if (options?.refreshImage === false) {
        const fileNames = musicardFileNamesFromMessage(player.vcMessage);
        if (fileNames.length === 0) {
          // No attachment on the message — fall through to a full edit to re-upload the image.
        } else {
          await player.vcMessage.edit(
            buildMusicardV2ControlsOnly({
              fileNames,
              components: (payload.components ?? []).slice(1) as MusicardActionRows,
            }),
          );
          return true;
        }
      }

      await player.vcMessage.edit(payload);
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

/** Strip controls from the VC card — keep the image, drop buttons. */
export async function endFleetVoiceChannelCard(
  player: any,
  workerId: WorkerId,
  message = player?.vcMessage,
) {
  if (!message) return false;

  markFleetVcCardFinalized(player);

  await message
    .edit(buildMusicardV2StripControls(musicardFileNamesFromMessage(message)))
    .catch(() => null);

  if (player && player.vcMessage?.id === message.id) {
    player.vcMessage = message;
  }

  return true;
}
