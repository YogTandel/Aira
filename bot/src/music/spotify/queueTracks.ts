import { enqueueResolvedMusic, resolveMusicQuery } from '@/music/resolve';
import { startPlayerPlayback } from '@/music/playerConnection';
import { waitForMusicBoot } from '@/music/recovery';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { assertPlayVoice, getOrCreateMusicPlayer } from '@/music/utils';
import type { SpotifyTrackRef } from '@/music/spotify/userApi';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

export async function queueSpotifyTracks(
  source: any,
  tracks: SpotifyTrackRef[],
  label: string,
): Promise<void> {
  const send = async (payload: ReturnType<typeof buildSimpleReply>) => {
    if (source.deferred || source.replied) return source.editReply(payload);
    return source.reply(payload);
  };

  const voice = assertPlayVoice(source.member, source.guild, source.client);
  if (!voice.ok) {
    return send(voice.error);
  }

  if (!tracks.length) {
    return send(buildSimpleReply(`${icons.cross} No tracks found in **${label}**.`, false));
  }

  if (!source.deferred && !source.replied && typeof source.deferReply === 'function') {
    await source.deferReply();
  }

  const riffy = source.client.riffy;
  if (!riffy) {
    return send(buildSimpleReply(`${icons.cross} Music system is not ready yet.`, false));
  }

  if (!(await waitForMusicBoot(source.client))) {
    return send(
      buildSimpleReply(
        `${icons.cross} Music is still starting after a restart. Try again in a few seconds.`,
        false,
      ),
    );
  }

  if (getConnectedLavalinkNodes(source.client).length === 0) {
    return send(buildSimpleReply(`${icons.cross} Lavalink is not connected.`, false));
  }

  let player = getOrCreateMusicPlayer(
    source.client,
    source.guild.id,
    voice.channel.id,
    source.channel.id,
  );

  if (!player) {
    return send(buildSimpleReply(`${icons.cross} Could not create a music player.`, false));
  }

  player.isAutoplay = false;

  let added = 0;
  const requester = source.user ?? source.author;

  for (const track of tracks) {
    try {
      const resolved = await resolveMusicQuery(riffy, track.url, requester);
      if (!resolved.ok) continue;

      const result = await enqueueResolvedMusic(player, resolved.resolve, requester);
      if (result.ok) added++;
    } catch (err) {
      logger.warn(`[Spotify] Failed to resolve ${track.url}:`, err);
    }
  }

  if (!added) {
    await setIdleVoiceStatus(source.client, player);
    if (!player.playing && !player.paused && !player.current) {
      try {
        player.destroy();
      } catch {
        // ignore
      }
    }
    return send(
      buildSimpleReply(`${icons.cross} Could not load any tracks from **${label}**.`, false),
    );
  }

  const isAlreadyPlaying = player.playing || player.paused || Boolean(player.current);
  if (isAlreadyPlaying && player.current) {
    await setPlayingVoiceStatus(source.client, player, player.current);
  } else if (!isAlreadyPlaying) {
    await setIdleVoiceStatus(source.client, player);
  }

  if (!player.playing && !player.paused) {
    const playback = await startPlayerPlayback(
      source.client,
      player,
      source.guild.id,
      voice.channel.id,
      source.channel.id,
    );

    if (!playback.ok) {
      return send(
        buildSimpleReply(
          `${icons.cross} Failed to connect to voice. Try \`/leave\` then play again.`,
          false,
        ),
      );
    }
  }

  return send(
    buildSimpleReply(
      `${icons.music} Playing **${label}** — added **${added}** track${added === 1 ? '' : 's'} to the queue.`,
      false,
    ),
  );
}
