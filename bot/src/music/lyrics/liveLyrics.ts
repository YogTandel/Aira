import {
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getLyricsSlot } from '@/music/lyrics/resolveLyricsWorker';
import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { playerLabel } from '@/music/fleet/guildWorkers';
import { getPlayer } from '@/music/utils';
import { getEnrichedTrackInfo } from '@/music/spotifyApi';
import { isManagerBot, isWorkerBot, getWorkerId } from '@/config/botRole';
import { safeDiscordMediaUrl } from '@/music/albumArt';
import { fetchLyricsForSlot } from '@/music/lyrics/fetchLyricsForTrack';
import { beginLyricsResponse } from '@/music/lyrics/lyricsRespond';
import {
  buildLyricsWindow,
  buildTrackSignature,
  findActiveLineIndex,
  type LrcLine,
} from '@/music/lyrics/parseLrc';
import { logger } from '@/utils/logger';

type LiveSession = {
  guildId: string;
  workerId: WorkerId;
  userId: string;
  client: any;
  lines: LrcLine[];
  trackSignature: string;
  provider?: string;
  interactionToken?: string;
  applicationId?: string;
  message?: any;
  frozen: boolean;
  lastPositionMs: number;
  lastActiveIndex: number;
  interval: ReturnType<typeof setInterval>;
};

const sessions = new Map<string, LiveSession>();
/** Soundy Musixmatch path uses 1s; keep the same. */
const TICK_MS = 1_000;
const LYRICS_LINES = 11;

function sessionKey(userId: string) {
  return userId;
}

function formatPosition(positionMs: number) {
  const mins = Math.floor(positionMs / 60_000);
  const secs = Math.floor((positionMs % 60_000) / 1000);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/** Soundy-style Components V2 lyrics card: thumbnail + scrolling bold line. */
function buildLiveLyricsContainer(input: {
  slot: FleetSlot;
  window: ReturnType<typeof buildLyricsWindow>;
  positionMs: number;
  workerId: WorkerId;
  provider?: string;
  artUrl?: string | null;
}) {
  const body = input.window
    .map((line) => {
      const text = line.text || '...';
      return line.active ? `**${text}**` : `-# ${text}`;
    })
    .join('\n');

  const title = input.slot.trackTitle ?? 'Unknown';
  const artist = input.slot.trackAuthor ?? 'Unknown';
  const provider = input.provider ? ` · ${input.provider}` : '';
  const art = safeDiscordMediaUrl(input.artUrl || input.slot.trackArtUrl);

  const container = new ContainerBuilder();

  const header = new SectionBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `# Lyrics for ${title}\n\n${body || '-# Waiting for lyrics…'}\n\n-# ${artist} · ${playerLabel(input.workerId)} · ${formatPosition(input.positionMs)}${provider}`,
    ),
  );

  header.setThumbnailAccessory(
    new ThumbnailBuilder().setURL(art).setDescription(`${title} - ${artist}`),
  );

  container.addSectionComponents(header);
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
  );
  container.addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Live synced lyrics`),
      )
      .setButtonAccessory(
        new ButtonBuilder()
          .setCustomId(`music:${input.workerId}:lyrics:close`)
          .setLabel('Close')
          .setStyle(ButtonStyle.Danger),
      ),
  );

  return container;
}

function livePayload(container: ContainerBuilder) {
  return {
    components: [container],
    embeds: [],
    flags: MessageFlags.IsComponentsV2,
  };
}

async function resolveLiveSlot(session: LiveSession): Promise<FleetSlot | null> {
  return getLyricsSlot(session.client, session.guildId, session.workerId);
}

function resolveEncodedTrack(client: any, guildId: string, workerId: WorkerId) {
  // Encoded track exists only on the process that owns the player.
  if (isWorkerBot() && getWorkerId() !== workerId) return null;
  if (isManagerBot() && workerId !== '0') return null;

  const player = getPlayer(client, guildId);
  if (!player?.current) return null;

  return player.current.track || player.current.encoded || null;
}

async function editLiveMessage(session: LiveSession, container: ContainerBuilder) {
  const payload = livePayload(container);

  if (session.message?.edit) {
    await session.message.edit(payload);
    return;
  }

  // Prefer Discord.js interaction edit if present on any open handle
  if (session.interactionToken && session.applicationId && session.client?.rest) {
    const { Routes } = await import('discord.js');
    await session.client.rest.patch(
      Routes.webhookMessage(session.applicationId, session.interactionToken, '@original'),
      {
        body: {
          components: [container.toJSON()],
          embeds: [],
          flags: MessageFlags.IsComponentsV2,
        },
      },
    );
  }
}

export async function startLiveLyrics(interaction: any, workerId: WorkerId) {
  const resolved = await getLyricsSlot(interaction.client, interaction.guild.id, workerId);
  const { send, sendError, getMessage } = await beginLyricsResponse(interaction);

  if (!resolved || (resolved.status !== 'playing' && resolved.status !== 'paused') || !resolved.trackTitle) {
    await sendError(
      buildSimpleReply(`${icons.cross} Start playback on ${playerLabel(workerId)} first.`),
    );
    return;
  }

  const liveSlot = resolved;
  const trackTitle = liveSlot.trackTitle!;

  // Show something immediately so Discord isn't stuck on "thinking…".
  let artUrl = liveSlot.trackArtUrl;
  const player = getPlayer(interaction.client, interaction.guild.id);
  if (player?.current) {
    artUrl = getEnrichedTrackInfo(player.current).thumbnail ?? artUrl;
  }

  const loadingContainer = buildLiveLyricsContainer({
    slot: liveSlot,
    window: [{ text: 'Fetching synced lyrics…', active: true, timeMs: 0 }],
    positionMs: liveSlot.positionMs,
    workerId,
    artUrl,
  });

  try {
    await send(livePayload(loadingContainer));
  } catch {
    // continue fetch even if loading edit fails
  }

  try {
    const encodedTrack = resolveEncodedTrack(
      interaction.client,
      interaction.guild.id,
      workerId,
    );

    const lyrics = await fetchLyricsForSlot({
      guildId: interaction.guild.id,
      workerId,
      title: trackTitle,
      artist: liveSlot.trackAuthor ?? 'Unknown',
      album: liveSlot.trackAlbum,
      durationMs: liveSlot.durationMs,
      encodedTrack,
    });

    if (!lyrics.syncedLines.length) {
      await send(
        buildSimpleReply(
          `${icons.cross} Live sync unavailable for **${liveSlot.trackTitle}**. Try Current Lyrics.`,
        ),
      );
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
    const window = buildLyricsWindow(lyrics.syncedLines, activeIndex, LYRICS_LINES);

    const container = buildLiveLyricsContainer({
      slot: liveSlot,
      window,
      positionMs: liveSlot.positionMs,
      workerId,
      provider: lyrics.provider,
      artUrl,
    });

    const reply = await send(livePayload(container));

    const session: LiveSession = {
      guildId: interaction.guild.id,
      workerId,
      userId: interaction.user.id,
      client: interaction.client,
      lines: lyrics.syncedLines,
      trackSignature,
      provider: lyrics.provider,
      interactionToken: interaction.token || undefined,
      applicationId: interaction.applicationId,
      message: interaction._lyricsMessage ?? getMessage() ?? reply,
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
    await send(buildSimpleReply(`${icons.cross} Could not start live lyrics.`)).catch(() => null);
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
    if (activeIndex === session.lastActiveIndex && !frozen) return;

    session.lastActiveIndex = activeIndex;
    const window = buildLyricsWindow(session.lines, activeIndex, LYRICS_LINES);
    const container = buildLiveLyricsContainer({
      slot,
      window,
      positionMs,
      workerId: session.workerId,
      provider: session.provider,
      artUrl: slot.trackArtUrl,
    });

    await editLiveMessage(session, container);
  } catch (err: any) {
    const code = err?.code ?? err?.rawError?.code;
    // Unknown interaction / expired token / message deleted — normal when session ends.
    if (code === 10062 || code === 10008 || code === 50027) return;
    logger.debug(`[LiveLyrics] tick skipped: ${err?.message ?? err}`);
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
  // Live lyrics is Components V2 — must update with V2 payload (not classic content/embeds).
  const payload = buildSimpleReply(`${icons.music} Live lyrics closed.`);
  await interaction.update(payload).catch(async () => {
    await interaction.editReply(payload).catch(() => null);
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
