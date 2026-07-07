import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildPlaySuccessPayload } from '@/music/ui/buildPlaylistUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { isMusicUrl, searchMusicSuggestions } from '@/music/resolve';
import { playErrorText, playMusicFromMember } from '@/music/playMusic';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import { waitForMusicBoot } from '@/music/recovery';
import { isUnknownInteractionError } from '@/music/slashRespond';
import { logger } from '@/utils/logger';

async function playQuery(
  source: any,
  query: string,
  requester: any,
  options?: { slashDeferred?: boolean },
) {
  if (!query.trim()) {
    return source.reply(buildSimpleReply(`${icons.cross} Provide a song name or URL.`, false));
  }

  const isSlash = Boolean(source.deferReply);
  if (isSlash && !options?.slashDeferred) {
    try {
      await source.deferReply();
    } catch (err) {
      if (!isUnknownInteractionError(err)) throw err;
    }
  }

  try {
    const result = await playMusicFromMember(
      source.client,
      source.member,
      source.channel.id,
      query,
      false,
    );

    if (!result.ok) {
      const err = buildSimpleReply(playErrorText(result.reason), false);
      return isSlash ? source.editReply(err) : source.reply(err);
    }

    if (isManagerBot() && isFleetMode() && result.workerId) {
      let message: string;
      if (result.type === 'playlist') {
        message = `${icons.music} Added **${result.count}** track${result.count === 1 ? '' : 's'}${result.title ? ` from **${result.title}**` : ''} on ${result.workerId === '0' ? 'Main Aira' : `Player ${result.workerId}`}.`;
      } else {
        message = `${icons.music} Added **${result.title}** to the queue on ${result.workerId === '0' ? 'Main Aira' : `Player ${result.workerId}`}.`;
      }

      const payload = buildSimpleReply(message, false);
      return isSlash ? source.editReply(payload) : source.reply(payload);
    }

    let message: string;
    let showPlaylistButton = false;

    if (result.type === 'playlist') {
      message = `${icons.music} Added **${result.count}** track${result.count === 1 ? '' : 's'}${result.title ? ` from **${result.title}**` : ''}.`;
    } else {
      message = `${icons.music} Added **${result.title}** to the queue.`;
      showPlaylistButton = true;
    }

    const payload = buildPlaySuccessPayload(message, showPlaylistButton);
    return isSlash ? source.editReply(payload) : source.reply(payload);
  } catch (err: any) {
    logger.error(`[Music] play command error: ${err?.message ?? err}`);
    const lavalinkHint =
      isManagerBot() && isFleetMode()
        ? 'Player bots may still be starting — try again in a few seconds.'
        : 'Check that at least one Lavalink node is online.';
    const reply = buildSimpleReply(`${icons.cross} Failed to play. ${lavalinkHint}`, false);
    return isSlash ? source.editReply(reply) : source.reply(reply);
  }
}

export async function execute(interaction: any) {
  try {
    await interaction.deferReply();
  } catch (err) {
    if (!isUnknownInteractionError(err)) throw err;
  }

  const query = interaction.options.getString('query', true);
  return playQuery(interaction, query, interaction.user, { slashDeferred: true });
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

  const riffy = interaction.client.riffy;
  if (!riffy) {
    return interaction.respond([]);
  }

  try {
    if (getConnectedLavalinkNodes(interaction.client).length === 0) {
      const ready = await waitForMusicBoot(interaction.client, 2_500);
      if (!ready) return interaction.respond([]);
    }

    const results = await searchMusicSuggestions(riffy, query, interaction.user);
    return interaction.respond(results.slice(0, 25));
  } catch (err) {
    logger.debug(`[Music] play autocomplete error: ${(err as Error)?.message ?? err}`);
    return interaction.respond([]);
  }
}
