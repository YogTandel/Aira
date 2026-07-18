import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildPlaySuccessPayload } from '@/music/ui/buildPlaylistUI';
import { buildQueuedPlayReply } from '@/music/buildQueuedPlayReply';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { isMusicUrl, isSpotifyCollectionUrl, searchMusicSuggestions } from '@/music/resolve';
import { playErrorText, playMusicFromMember } from '@/music/playMusic';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import { waitForMusicBoot } from '@/music/recovery';
import { isUnknownInteractionError } from '@/music/slashRespond';
import { beginSpotifyLoading } from '@/commands/spotify/ui';
import { buildFleetPlayReplyPayload, buildFleetVcCardPayload } from '@/music/fleet/renderFleetCard';
import type { WorkerId } from '@/music/fleet/types';
import { registerFleetPlayReply, syncFleetPlayReplyCard } from '@/music/fleet/fleetPlayReply';
import { markFleetVcCardActive, syncFleetVoiceChannelCard } from '@/music/fleet/fleetVcCard';
import { getMusicSettings, isFleetMusicPanel } from '@/music/db/musicDb';
import { syncFleetPlayingUi } from '@/music/fleet/syncFleetPlayingUi';
import { getPlayer } from '@/music/utils';
import { logger } from '@/utils/logger';

async function buildFleetPlayChannelReply(client: any, guildId: string, workerId: WorkerId) {
  const player = workerId === '0' ? getPlayer(client, guildId) : undefined;
  if (player) {
    return buildFleetVcCardPayload(client, guildId, workerId, player);
  }

  let payload = await buildFleetPlayReplyPayload(client, guildId, workerId);
  if (!payload && workerId !== '0') {
    await new Promise((resolve) => setTimeout(resolve, 800));
    payload = await buildFleetPlayReplyPayload(client, guildId, workerId);
  }
  return payload;
}

function fleetPlayAddedText(result: {
  type: string;
  title?: string;
  count?: number;
  workerId?: WorkerId;
}) {
  const label = result.workerId === '0' ? 'Main Aira' : `Player ${result.workerId}`;
  if (result.type === 'playlist') {
    return `${icons.music} Added **${result.count}** track${result.count === 1 ? '' : 's'}${result.title ? ` from **${result.title}**` : ''} on ${label}.`;
  }
  return `${icons.music} Added **${result.title}** to the queue on ${label}.`;
}

function fleetPlayNowText(
  result: { type: string; title?: string; count?: number; workerId?: WorkerId },
  voiceChannelName: string,
) {
  const label = result.workerId === '0' ? 'Aira' : `Player ${result.workerId}`;
  if (result.type === 'playlist') {
    return `${icons.music} Playing **${result.count}** track${result.count === 1 ? '' : 's'}${result.title ? ` from **${result.title}**` : ''} on **${label}** in **${voiceChannelName}**.`;
  }
  return `${icons.music} Playing **${result.title ?? 'track'}** on **${label}** in **${voiceChannelName}**.`;
}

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
    const loading = isSpotifyCollectionUrl(query)
      ? await beginSpotifyLoading(source, 'Playlist')
      : null;

    const result = await playMusicFromMember(
      source.client,
      source.member,
      source.channel.id,
      query,
      false,
      loading
        ? async (progress) => {
            loading.setLabel(progress.name || 'Playlist');
            await loading.update(progress.phase, {
              current: progress.current,
              total: progress.total,
            });
          }
        : undefined,
    );

    if (!result.ok) {
      const err = buildSimpleReply(playErrorText(result.reason), false);
      if (loading) return loading.finish(err);
      return isSlash ? source.editReply(err) : source.reply(err);
    }

    if (isManagerBot() && isFleetMode() && result.workerId) {
      const settings = await getMusicSettings(source.guild.id);
      const voiceChannelName = source.member?.voice?.channel?.name ?? 'voice';

      // Already playing — reply with enqueued card (or text fallback).
      if (result.queued) {
        const payload = buildQueuedPlayReply(result, { fleetLabel: true });
        return isSlash ? source.editReply(payload) : source.reply(payload);
      }

      // Setup panel mode: keep slash reply short — send the musicard in VC chat.
      if (isFleetMusicPanel(settings)) {
        const payload = buildSimpleReply(fleetPlayNowText(result, voiceChannelName), false);
        const sent = isSlash ? await source.editReply(payload) : await source.reply(payload);

        if (result.workerId === '0') {
          const player = getPlayer(source.client, source.guild.id);
          if (player) {
            markFleetVcCardActive(player);
            void syncFleetVoiceChannelCard(source.client, source.guild.id, player, '0', {
              refreshImage: true,
            }).catch(() => null);
            void syncFleetPlayingUi(source.client, source.guild.id, {
              player,
              workerId: '0',
              forceImage: true,
            }).catch(() => null);
          }
        } else {
          // Worker owns the VC card via trackStart; refresh setup panel from Redis.
          void syncFleetPlayingUi(source.client, source.guild.id, {
            workerId: result.workerId,
            forceImage: true,
            panelOnly: true,
          }).catch(() => null);
        }

        return sent;
      }

      const cardPayload = await buildFleetPlayChannelReply(
        source.client,
        source.guild.id,
        result.workerId,
      );

      if (cardPayload) {
        const replyPayload =
          result.type === 'playlist'
            ? { content: fleetPlayAddedText(result), ...cardPayload }
            : cardPayload;
        const sent = isSlash
          ? await source.editReply(replyPayload)
          : await source.reply(replyPayload);
        if (sent?.id) {
          registerFleetPlayReply(source.guild.id, result.workerId, sent);
          void syncFleetPlayReplyCard(source.client, source.guild.id, result.workerId, {
            player: result.workerId === '0' ? getPlayer(source.client, source.guild.id) : undefined,
            forceImage: true,
          }).catch(() => null);
        }
        return sent;
      }

      const payload = buildSimpleReply(fleetPlayAddedText(result), false);
      return isSlash ? source.editReply(payload) : source.reply(payload);
    }

    if (result.queued) {
      const payload = buildQueuedPlayReply(result);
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
        : 'Check that at least one audio node (NodeLink) is online.';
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
