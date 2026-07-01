import { MessageFlags } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  enqueueResolvedMusic,
  isMusicUrl,
  resolveMusicQuery,
  searchMusicSuggestions,
} from '@/music/resolve';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { assertPlayVoice, getOrCreateMusicPlayer } from '@/music/utils';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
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
    await source.deferReply({ flags: MessageFlags.IsComponentsV2 });
  }

  const riffy = source.client.riffy;
  if (!riffy) {
    const err = buildSimpleReply(`${icons.cross} Music system is not ready yet.`, false);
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
    const resolved = await resolveMusicQuery(riffy, query, requester);
    if (!resolved.ok) {
      const err = buildSimpleReply(buildPlayErrorMessage(resolved.reason), false);
      return isSlash ? source.editReply(err) : source.reply(err);
    }

    const player = getOrCreateMusicPlayer(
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
      try {
        await player.play();
      } catch (playErr: any) {
        logger.error(`[Music] player.play failed: ${playErr?.message ?? playErr}`);
        await setIdleVoiceStatus(source.client, player);
        player.destroy();
        const err = buildSimpleReply(
          `${icons.cross} Failed to start playback. Make sure Lavalink is connected and try again.`,
          false,
        );
        return isSlash ? source.editReply(err) : source.reply(err);
      }
    }

    let message: string;
    if (result.type === 'playlist') {
      message = `${icons.music} Added **${result.count}** tracks from **${result.name}**.`;
    } else {
      message = `${icons.music} Added **${result.title}** to the queue.`;
    }

    const payload = buildSimpleReply(message, false);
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
