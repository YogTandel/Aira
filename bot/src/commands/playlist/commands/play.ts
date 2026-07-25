import { MessageFlags } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { enqueueResolvedMusic, resolveMusicQuery } from '@/music/resolve';
import { startPlayerPlayback } from '@/music/playerConnection';
import { waitForMusicBoot } from '@/music/recovery';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import { getPlaylistByName, getPlaylistTracks } from '@/music/playlists';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { assertPlayVoice, getOrCreateMusicPlayer } from '@/music/utils';
import { logger } from '@/utils/logger';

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
      `${icons.cross} Music is still starting after a restart. Try again in a few seconds.`,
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

  let added = 0;
  const requester = source.user ?? source.author;

  for (const stored of tracks) {
    try {
      const resolved = await resolveMusicQuery(riffy, stored.trackUri, requester);
      if (!resolved.ok) continue;

      const result = await enqueueResolvedMusic(player, resolved.resolve, requester);
      if (result.ok) added++;
    } catch (err) {
      logger.warn(`[Playlist] Failed to resolve ${stored.trackUri}:`, err);
    }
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

  const message = `${icons.music} Playing **${playlist.name}** — added **${added}** track${added === 1 ? '' : 's'} to the queue.`;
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
