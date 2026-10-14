import { MessageFlags } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { PLAYLIST_MAX_TRACKS, enqueueResolvedMusic, resolveMusicQuery } from '@/music/resolve';
import { startPlayerPlayback } from '@/music/playerConnection';
import {
  clearPlaylistFilling,
  markPlaylistFilling,
} from '@/music/playlistFillGuard';
import { waitForMusicBoot } from '@/music/recovery';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import { getPlaylistByName, getPlaylistTracks } from '@/music/playlists';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { assertPlayVoice, getOrCreateMusicPlayer, getPlayer } from '@/music/utils';
import { logger } from '@/utils/logger';

/** Space between resolves so NodeLink/YouTube are not hammered while loading a saved playlist. */
const RESOLVE_GAP_MS = 1_500;
/** Fully load these before starting playback; the rest fill in the background. */
const PRELOAD_COUNT = 5;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function resolveAndEnqueueStored(
  riffy: any,
  player: any,
  trackUri: string,
  requester: any,
): Promise<boolean> {
  try {
    const resolved = await resolveMusicQuery(riffy, trackUri, requester);
    if (!resolved.ok) return false;
    const result = await enqueueResolvedMusic(player, resolved.resolve, requester);
    return result.ok;
  } catch (err) {
    logger.warn(`[Playlist] Failed to resolve ${trackUri}:`, err);
    return false;
  }
}

/** Load the remaining stored tracks after playback has started (non-blocking, spaced). */
async function fillPlaylistBackground(options: {
  client: any;
  guildId: string;
  voiceChannelId: string;
  textChannelId: string;
  riffy: any;
  requester: any;
  name: string;
  remaining: { trackUri: string }[];
}) {
  const { client, guildId, voiceChannelId, textChannelId, riffy, requester, name, remaining } =
    options;
  let filled = 0;

  try {
    for (let i = 0; i < remaining.length; i++) {
      const player = getPlayer(client, guildId);
      if (!player?.connected) {
        logger.warn(`[Playlist] Background fill stopped — player gone (${name})`);
        return;
      }

      const wasIdle =
        !player.playing && !player.paused && (player.queue?.length ?? 0) === 0 && !player.current;

      if (await resolveAndEnqueueStored(riffy, player, remaining[i]!.trackUri, requester)) {
        filled += 1;

        // Queue drained mid-fill — resume so playlist keeps playing.
        if (wasIdle || (!player.playing && !player.paused && !player.current)) {
          const playback = await startPlayerPlayback(
            client,
            player,
            guildId,
            voiceChannelId || player.voiceChannel,
            textChannelId || player.textChannel,
          );
          if (playback.ok && playback.player.current) {
            void setPlayingVoiceStatus(client, playback.player, playback.player.current);
          }
        }
      }

      if (i < remaining.length - 1) await sleep(RESOLVE_GAP_MS);
    }

    logger.info(`[Playlist] Background fill done for "${name}" (+${filled}/${remaining.length})`);
  } finally {
    clearPlaylistFilling(guildId);
    const p = getPlayer(client, guildId);
    if (p && !p.playing && !p.paused && (p.queue?.length ?? 0) === 0) {
      void import('@/music/leaveTimeouts').then(({ ensureQueueEndLeave, destroyIfStillIdle }) => {
        ensureQueueEndLeave(guildId, () => destroyIfStillIdle(client, guildId));
      });
    }
  }
}

export async function run(source: any, name: string) {
  const userId = source.user?.id ?? source.author?.id;
  const isSlash = Boolean(source.deferReply);

  const voice = assertPlayVoice(source.member, source.guild, source.client);
  if (!voice.ok) return source.reply(voice.error);

  const playlist = await getPlaylistByName(userId, name);
  if (!playlist) {
    return source.reply(
      buildSimpleReply(`${icons.cross} No playlist named **${name.trim()}**.`, false),
    );
  }

  const tracks = await getPlaylistTracks(playlist.id);
  if (!tracks.length) {
    return source.reply(
      buildSimpleReply(`${icons.cross} **${playlist.name}** is empty. Add tracks first.`, false),
    );
  }

  if (isSlash) {
    await source.deferReply({ flags: MessageFlags.IsComponentsV2 });
  }

  const riffy = source.client.riffy;
  if (!riffy) {
    const err = buildSimpleReply(`${icons.cross} Music system is not ready yet.`, false);
    return isSlash ? source.editReply(err) : source.reply(err);
  }

  if (!(await waitForMusicBoot(source.client))) {
    const err = buildSimpleReply(
      `${icons.cross} Audio node is not connected. Check \`/node\` status and \`src/config/nodes.ts\`, then try again.`,
      false,
    );
    return isSlash ? source.editReply(err) : source.reply(err);
  }

  if (getConnectedLavalinkNodes(source.client).length === 0) {
    const err = buildSimpleReply(`${icons.cross} Lavalink is not connected.`, false);
    return isSlash ? source.editReply(err) : source.reply(err);
  }

  let player = getOrCreateMusicPlayer(
    source.client,
    source.guild.id,
    voice.channel.id,
    source.channel.id,
  );

  if (!player) {
    const err = buildSimpleReply(`${icons.cross} Could not create a music player.`, false);
    return isSlash ? source.editReply(err) : source.reply(err);
  }

  const requester = source.user ?? source.author;
  // Only load the first 100 tracks if the playlist is larger.
  const queued = tracks.slice(0, PLAYLIST_MAX_TRACKS);
  const totalToLoad = queued.length;

  // Preload the first few tracks (spaced) so playback can start reliably.
  let added = 0;
  let cursor = 0;
  while (cursor < queued.length && added < PRELOAD_COUNT) {
    const stored = queued[cursor]!;
    cursor += 1;
    if (await resolveAndEnqueueStored(riffy, player, stored.trackUri, requester)) {
      added++;
    }
    if (cursor < queued.length) await sleep(RESOLVE_GAP_MS);
  }

  if (!added) {
    await setIdleVoiceStatus(source.client, player);
    player.destroy();
    const err = buildSimpleReply(
      `${icons.cross} Could not load any tracks from **${playlist.name}**.`,
      false,
    );
    return isSlash ? source.editReply(err) : source.reply(err);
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
      const err = buildSimpleReply(
        `${icons.cross} Failed to connect to voice. Try \`/leave\` then play again.`,
        false,
      );
      return isSlash ? source.editReply(err) : source.reply(err);
    }

    player = playback.player;
  }

  // Load the rest of the playlist in the background (spaced) so every song loads reliably.
  const remaining = queued.slice(cursor);
  if (remaining.length) {
    markPlaylistFilling(source.guild.id);
    void fillPlaylistBackground({
      client: source.client,
      guildId: source.guild.id,
      voiceChannelId: voice.channel.id,
      textChannelId: source.channel.id,
      riffy,
      requester,
      name: playlist.name,
      remaining,
    });
  }

  const message = `${icons.music} Playing **${playlist.name}** — loading **${totalToLoad}** track${totalToLoad === 1 ? '' : 's'} into the queue.`;
  const payload = buildSimpleReply(message, false);
  return isSlash ? source.editReply(payload) : source.reply(payload);
}

export async function execute(interaction: any) {
  const name = interaction.options.getString('name', true);
  return run(interaction, name);
}

export async function executePrefix(message: any, args: string[]) {
  return run(message, args.join(' '));
}
