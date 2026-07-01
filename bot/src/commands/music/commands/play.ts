import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildPlaySuccessPayload } from '@/music/ui/buildPlaylistUI';
import {
  enqueueResolvedMusic,
  isMusicUrl,
  resolveMusicQuery,
  searchMusicSuggestions,
} from '@/music/resolve';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { assertPlayVoice, getOrCreateMusicPlayer } from '@/music/utils';
import { startPlayerPlayback } from '@/music/playerConnection';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import { waitForMusicBoot } from '@/music/recovery';
import { logger } from '@/utils/logger';

function buildPlayErrorMessage(reason: 'empty' | 'spotify_api' | 'error') {
  if (reason === 'spotify_api') {
    return (
      `${icons.cross} Could not load that track. ` +
      'Check Lavalink is running, Spotify credentials in `.env`, and try a full `open.spotify.com` URL.'
    );
  }

  if (reason === 'error') {
    return `${icons.cross} Could not resolve that query. Check the bot logs and try again.`;
  }

  return `${icons.cross} No results found for that query.`;
}

async function playQuery(source: any, query: string, requester: any) {
  const voice = assertPlayVoice(source.member, source.guild, source.client);
  if (!voice.ok) return source.reply(voice.error);

  if (!query.trim()) {
    return source.reply(buildSimpleReply(`${icons.cross} Provide a song name or URL.`, false));
  }

  const isSlash = Boolean(source.deferReply);
  if (isSlash) {
    await source.deferReply();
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
    const err = buildSimpleReply(
      `${icons.cross} Lavalink is not connected. Run \`bun run lavalink\` and restart the bot.`,
      false,
    );
    return isSlash ? source.editReply(err) : source.reply(err);
  }

  try {
    let player = getOrCreateMusicPlayer(
      source.client,
      source.guild.id,
      voice.channel.id,
      source.channel.id,
    );
    if (!player) {
      const err = buildSimpleReply(
        `${icons.cross} Could not create a music player. Join the same voice channel as the bot.`,
        false,
      );
      return isSlash ? source.editReply(err) : source.reply(err);
    }

    const resolved = await resolveMusicQuery(riffy, query, requester);
    if (!resolved.ok) {
      const err = buildSimpleReply(buildPlayErrorMessage(resolved.reason), false);
      return isSlash ? source.editReply(err) : source.reply(err);
    }

    player.isAutoplay = false;

    const isAlreadyPlaying = player.playing || player.paused || Boolean(player.current);
    if (isAlreadyPlaying && player.current) {
      await setPlayingVoiceStatus(source.client, player, player.current);
    } else if (!isAlreadyPlaying) {
      await setIdleVoiceStatus(source.client, player);
    }

    const result = await enqueueResolvedMusic(player, resolved.resolve, requester);
    if (!result.ok) {
      await setIdleVoiceStatus(source.client, player);
      player.destroy();
      const err = buildSimpleReply(buildPlayErrorMessage(result.reason), false);
      return isSlash ? source.editReply(err) : source.reply(err);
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
        logger.error('[Music] player.play failed: voice connection not ready');
        await setIdleVoiceStatus(source.client, player);
        const err = buildSimpleReply(
          `${icons.cross} Failed to connect to voice. Try \`/leave\` then play again.`,
          false,
        );
        return isSlash ? source.editReply(err) : source.reply(err);
      }

      player = playback.player;
    }

    let message: string;
    let showPlaylistButton = false;

    if (result.type === 'playlist') {
      message = `${icons.music} Added **${result.count}** tracks from **${result.name}**.`;
    } else {
      message = `${icons.music} Added **${result.title}** to the queue.`;
      showPlaylistButton = true;
    }

    const payload = buildPlaySuccessPayload(message, showPlaylistButton);
    return isSlash ? source.editReply(payload) : source.reply(payload);
  } catch (err: any) {
    logger.error(`[Music] play command error: ${err?.message ?? err}`);
    const reply = buildSimpleReply(
      `${icons.cross} Failed to play. Check that at least one Lavalink node is online.`,
      false,
    );
    return isSlash ? source.editReply(reply) : source.reply(reply);
  }
}

export async function execute(interaction: any) {
  const query = interaction.options.getString('query', true);
  return playQuery(interaction, query, interaction.user);
}

export async function executePrefix(message: any, args: string[]) {
  return playQuery(message, args.join(' '), message.author);
}

export async function autocomplete(interaction: any) {
  const query = interaction.options.getFocused()?.trim() ?? '';

  if (!query) {
    return interaction.respond([]);
  }

  if (!isMusicUrl(query) && query.length < 2) {
    return interaction.respond([]);
  }

  try {
    const results = await searchMusicSuggestions(
      interaction.client.riffy,
      query,
      interaction.user,
    );
    return interaction.respond(results.slice(0, 25));
  } catch {
    return interaction.respond([]);
  }
}
