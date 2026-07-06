import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  Routes,
} from 'discord.js';

import { isManagerBot } from '@/config/botRole';
import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildFleetSlotFromPlayer } from '@/music/fleet/workerState';
import { getSlotForWorker } from '@/music/fleet/router';
import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { fetchLyricsForSlot } from '@/music/lyrics/fetchLyricsForTrack';
import {
  buildLyricsWindow,
  buildTrackSignature,
  findActiveLineIndex,
  type LrcLine,
} from '@/music/lyrics/parseLrc';
import { getSlotPositionMs } from '@/music/playerPosition';
import { getPlayer } from '@/music/utils';
import { logger } from '@/utils/logger';

type LiveSession = {
  guildId: string;
  workerId: WorkerId;
  userId: string;
  client: any;
  lines: LrcLine[];
  trackSignature: string;
  interactionToken: string;
  applicationId: string;
  interval: ReturnType<typeof setInterval>;
  frozen: boolean;
  lastPositionMs: number;
  lastActiveIndex: number;
};

const sessions = new Map<string, LiveSession>();
const TICK_MS = 1_500;

function sessionKey(userId: string) {
  return userId;
}

function formatLiveEmbed(slot: FleetSlot, window: ReturnType<typeof buildLyricsWindow>, positionMs: number) {
  const body = window
    .map((line) => (line.active ? `**${line.text}**` : `_${line.text}_`))
    .join('\n');

  const mins = Math.floor(positionMs / 60_000);
  const secs = Math.floor((positionMs % 60_000) / 1000);
  const time = `${mins}:${secs.toString().padStart(2, '0')}`;

  return new EmbedBuilder()
    .setTitle(`Now Playing — ${slot.trackTitle ?? 'Unknown'}`)
    .setDescription(body || '_Waiting for lyrics…_')
    .setFooter({
      text: `${slot.trackAuthor ?? 'Unknown'} · Player ${slot.workerId} · ${time}`,
    });
}

function liveComponents(workerId: WorkerId) {
  return [
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`music:${workerId}:lyrics:close`)
        .setLabel('Close Live Lyrics')
        .setStyle(ButtonStyle.Danger),
    ),
  ];
}

async function getLiveSlot(
  client: any,
  guildId: string,
  workerId: WorkerId,
): Promise<FleetSlot | null> {
  if (workerId === '0' && isManagerBot()) {
    const player = getPlayer(client, guildId);
    if (player?.current && (player.playing || player.paused)) {
      return buildFleetSlotFromPlayer('0', guildId, client, player);
    }
  }

  const slot = await getSlotForWorker(guildId, workerId);
  if (!slot?.trackTitle) return null;

  return {
    ...slot,
    positionMs: getSlotPositionMs(slot),
  };
}

async function resolveLiveSlot(session: LiveSession): Promise<FleetSlot | null> {
  return getLiveSlot(session.client, session.guildId, session.workerId);
}

async function editLiveMessage(session: LiveSession, embed: EmbedBuilder) {
  await session.client.rest.patch(
    Routes.webhookMessage(session.applicationId, session.interactionToken, '@original'),
    {
      body: {
        embeds: [embed.toJSON()],
        components: liveComponents(session.workerId).map((row) => row.toJSON()),
        flags: MessageFlags.Ephemeral,
      },
    },
  );
}

export async function startLiveLyrics(interaction: any, workerId: WorkerId) {
  const resolved = await getLiveSlot(interaction.client, interaction.guild.id, workerId);

  if (!resolved || (resolved.status !== 'playing' && resolved.status !== 'paused') || !resolved.trackTitle) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Start playback on Player ${workerId} first.`, true),
    );
    return;
  }

  const liveSlot = resolved;
  const trackTitle = liveSlot.trackTitle!;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const lyrics = await fetchLyricsForSlot({
      guildId: interaction.guild.id,
      workerId,
      title: trackTitle,
      artist: liveSlot.trackAuthor ?? 'Unknown',
      album: liveSlot.trackAlbum,
      durationMs: liveSlot.durationMs,
    });

    if (!lyrics.syncedLines.length) {
      await interaction.editReply({
        ...buildSimpleReply(
          `${icons.cross} Live sync unavailable for **${liveSlot.trackTitle}**. Try Current Lyrics.`,
          true,
        ),
      });
      return;
    }

    endLiveLyricsSession(interaction.user.id);

    const trackSignature = buildTrackSignature({
      title: trackTitle,
      artist: liveSlot.trackAuthor ?? 'Unknown',
      album: liveSlot.trackAlbum,
      durationMs: liveSlot.durationMs,
    });

    const activeIndex = findActiveLineIndex(lyrics.syncedLines, liveSlot.positionMs);
    const window = buildLyricsWindow(lyrics.syncedLines, activeIndex);
    const embed = formatLiveEmbed(liveSlot, window, liveSlot.positionMs);

    await interaction.editReply({
      embeds: [embed],
      components: liveComponents(workerId),
      flags: MessageFlags.Ephemeral,
    });

    const session: LiveSession = {
      guildId: interaction.guild.id,
      workerId,
      userId: interaction.user.id,
      client: interaction.client,
      lines: lyrics.syncedLines,
      trackSignature,
      interactionToken: interaction.token,
      applicationId: interaction.applicationId,
      frozen: liveSlot.paused,
      lastPositionMs: liveSlot.positionMs,
      lastActiveIndex: activeIndex,
      interval: setInterval(() => {
        void tickLiveLyrics(interaction.user.id);
      }, TICK_MS),
    };

    sessions.set(sessionKey(interaction.user.id), session);
  } catch (err) {
    logger.error('[LiveLyrics] start error:', err);
    await interaction.editReply({
      ...buildSimpleReply(`${icons.cross} Could not start live lyrics.`, true),
    });
  }
}

async function tickLiveLyrics(userId: string) {
  const session = sessions.get(sessionKey(userId));
  if (!session) return;

  try {
    const slot = await resolveLiveSlot(session);
    if (!slot?.trackTitle) {
      endLiveLyricsSession(userId);
      return;
    }

    const currentSignature = buildTrackSignature({
      title: slot.trackTitle,
      artist: slot.trackAuthor ?? 'Unknown',
      album: slot.trackAlbum,
      durationMs: slot.durationMs,
    });
    if (currentSignature !== session.trackSignature) {
      endLiveLyricsSession(userId);
      return;
    }

    if (slot.status === 'idle') {
      endLiveLyricsSession(userId);
      return;
    }

    const frozen = slot.paused;
    const positionMs = frozen ? session.lastPositionMs : slot.positionMs;
    if (!frozen) session.lastPositionMs = positionMs;

    const activeIndex = findActiveLineIndex(session.lines, positionMs);
    const timeChanged =
      Math.floor(session.lastPositionMs / 1000) !== Math.floor(positionMs / 1000);
    if (activeIndex === session.lastActiveIndex && !frozen && !timeChanged) return;

    session.lastActiveIndex = activeIndex;
    const window = buildLyricsWindow(session.lines, activeIndex);
    const embed = formatLiveEmbed(slot, window, positionMs);

    await editLiveMessage(session, embed);
  } catch (err) {
    logger.warn('[LiveLyrics] tick error:', err);
  }
}

export function endLiveLyricsSession(userId: string) {
  const session = sessions.get(sessionKey(userId));
  if (!session) return;

  clearInterval(session.interval);
  sessions.delete(sessionKey(userId));
}

export async function endLiveLyricsForWorker(guildId: string, workerId: WorkerId) {
  for (const [userId, session] of sessions) {
    if (session.guildId === guildId && session.workerId === workerId) {
      endLiveLyricsSession(userId);
    }
  }
}

export async function closeLiveLyrics(interaction: any) {
  endLiveLyricsSession(interaction.user.id);
  await interaction.update({
    content: `${icons.music} Live lyrics closed.`,
    embeds: [],
    components: [],
  });
}

export function refreshLiveLyricsForGuild(guildId: string) {
  for (const [userId, session] of sessions) {
    if (session.guildId === guildId) {
      void tickLiveLyrics(userId);
    }
  }
}

export function shutdownLiveLyrics() {
  for (const userId of sessions.keys()) endLiveLyricsSession(userId);
}
