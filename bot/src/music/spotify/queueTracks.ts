import { MessageFlags } from 'discord.js';

import { enqueueResolvedMusic, resolveMusicQuery } from '@/music/resolve';
import { startPlayerPlayback } from '@/music/playerConnection';
import { waitForMusicBoot } from '@/music/recovery';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { assertPlayVoice, getOrCreateMusicPlayer } from '@/music/utils';
import type { SpotifyTrackRef } from '@/music/spotify/userApi';
import type { SpotifyLoadingHandle } from '@/commands/spotify/ui';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

export async function queueSpotifyTracks(
  source: any,
  tracks: SpotifyTrackRef[],
  label: string,
  loading?: SpotifyLoadingHandle,
): Promise<void> {
  const send = async (payload: ReturnType<typeof buildSimpleReply>) => {
    if (loading) {
      await loading.finish(payload);
      return;
    }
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

  if (!loading && !source.deferred && !source.replied && typeof source.deferReply === 'function') {
    await source.deferReply({ flags: MessageFlags.IsComponentsV2 });
  }

  await loading?.update('resolving', { current: 0, total: tracks.length });

  const riffy = source.client.riffy;
  if (!riffy) {
    return send(buildSimpleReply(`${icons.cross} Music system is not ready yet.`, false));
  }

  if (!(await waitForMusicBoot(source.client))) {
    return send(
      buildSimpleReply(
        `${icons.cross} Audio node is not connected. Check \`/node\` status and \`src/config/nodes.ts\`, then try again.`,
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

  let added = 0;
  const requester = source.user ?? source.author;
  const total = tracks.length;

  await loading?.update('queuing', { current: 0, total });

  for (let i = 0; i < tracks.length; i++) {
    const track = tracks[i]!;
    try {
      const resolved = await resolveMusicQuery(riffy, track.url, requester);
      if (!resolved.ok) {
        await loading?.update('queuing', { current: i + 1, total });
        continue;
      }

      const result = await enqueueResolvedMusic(player, resolved.resolve, requester);
      if (result.ok) added++;
    } catch (err) {
      logger.warn(`[Spotify] Failed to resolve ${track.url}:`, err);
    }

    await loading?.update('queuing', { current: i + 1, total });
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

  await loading?.update('starting', { current: added, total });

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
