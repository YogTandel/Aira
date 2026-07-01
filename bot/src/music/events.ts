import { icons } from '@/utils/icons';
import {
  buildNowPlayingPayload,
} from '@/commands/music/ui/buildNowPlayingUI';
import {
  cacheMusicard,
  editNowPlayingState,
  getCachedMusicard,
  renderNowPlayingCard,
  resolveMusicardBuffer,
  startNowPlayingUpdater,
  stopNowPlayingUpdater,
} from '@/music/nowPlayingCard';
import { enrichTrackFromSpotify } from '@/music/spotifyApi';
import {
  setIdleVoiceStatus,
  setPlayingVoiceStatus,
} from '@/music/voiceChannelStatus';
import { logger } from '@/utils/logger';
import { buildSimpleReply } from '@/ui/SimpleUI';

export function registerMusicEvents(client: any) {
  const riffy = client.riffy;
  if (!riffy) return;

  riffy.on('trackStart', async (player: any, track: any) => {
    try {
      const channel = client.channels.cache.get(player.textChannel);
      if (!channel?.isTextBased?.()) return;

      stopNowPlayingUpdater(player);
      player.queueEndedByUser = undefined;

      await enrichTrackFromSpotify(track);
      await setPlayingVoiceStatus(client, player, track);

      const previousMessage = player.message;
      player.message = null;

      const musicard = await renderNowPlayingCard(player, track);
      const payload = buildNowPlayingPayload(musicard, player);

      player.message = await channel.send(payload);
      cacheMusicard(player.message.id, musicard);

      if (previousMessage) {
        const prevMusicard =
          getCachedMusicard(previousMessage.id) ?? resolveMusicardBuffer(player, previousMessage);
        await editNowPlayingState(previousMessage, prevMusicard, {
          kind: 'disabled',
          label: 'Ended',
        }).catch(() => null);
      }

      startNowPlayingUpdater(player, client);
    } catch (err) {
      logger.error('[Music] trackStart error:', err);
    }
  });

  riffy.on('queueEnd', async (player: any) => {
    try {
      stopNowPlayingUpdater(player);

      const channel = client.channels.cache.get(player.textChannel);
      const musicard = resolveMusicardBuffer(player);

      if (player.message && !player.queueEndedByUser) {
        await editNowPlayingState(player.message, musicard, {
          kind: 'disabled',
          label: 'Ended',
        }).catch(() => null);
      }

      if (player.isAutoplay === true) {
        player.autoplay(player);
        return;
      }

      await setIdleVoiceStatus(client, player);
      player.destroy();

      if (channel?.isTextBased?.()) {
        await channel.send(
          buildSimpleReply(`${icons.music} Queue ended.`, false),
        );
      }
    } catch (err) {
      logger.error('[Music] queueEnd error:', err);
    }
  });

  riffy.on('trackError', async (player: any, track: any, payload: any) => {
    const message = payload?.exception?.message ?? payload?.message ?? 'Unknown playback error';
    logger.error(
      `[Music] track error in ${player.guildId}: ${message}`,
      track?.info?.title,
    );

    const channel = client.channels.cache.get(player.textChannel);
    if (channel?.isTextBased?.()) {
      await channel
        .send(
          buildSimpleReply(
            `${icons.cross} Failed to play **${track?.info?.title ?? 'that track'}**. Skipping…`,
            false,
          ),
        )
        .catch(() => null);
    }
  });
}
