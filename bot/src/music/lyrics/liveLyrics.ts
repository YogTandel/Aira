import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { fetchLyricsForSlot } from '@/music/lyrics/fetchLyricsForTrack';
import {
  buildLyricsWindow,
  buildTrackSignature,
  findActiveLineIndex,
  type LrcLine,
} from '@/music/lyrics/parseLrc';
import { getSlotForWorker } from '@/music/fleet/router';
import type { WorkerId } from '@/music/fleet/types';

type LiveSession = {
  guildId: string;
  workerId: WorkerId;
  userId: string;
  lines: LrcLine[];
  trackSignature: string;
  interactionToken: string;
  applicationId: string;
  messageId?: string;
  interval: ReturnType<typeof setInterval>;
  frozen: boolean;
  lastPositionMs: number;
};

const sessions = new Map<string, LiveSession>();

function sessionKey(userId: string) {
  return userId;
}

function formatLiveEmbed(slot: any, window: ReturnType<typeof buildLyricsWindow>) {
  const body = window
    .map((line) => (line.active ? `**${line.text}**` : `_${line.text}_`))
    .join('\n');

  return new EmbedBuilder()
    .setTitle(`Now Playing — ${slot.trackTitle ?? 'Unknown'}`)
    .setDescription(body || '_Waiting for lyrics…_')
    .setFooter({ text: `${slot.trackAuthor ?? 'Unknown'} · Player ${slot.workerId}` });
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

async function editLiveMessage(session: LiveSession, embed: EmbedBuilder) {
  const url = `https://discord.com/api/v10/webhooks/${session.applicationId}/${session.interactionToken}/messages/@original`;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      embeds: [embed.toJSON()],
      components: liveComponents(session.workerId).map((r) => r.toJSON()),
    }),
  });

  if (res.ok) {
    const data = (await res.json()) as { id?: string };
    if (data.id) session.messageId = data.id;
  }
}

export async function startLiveLyrics(interaction: any, workerId: WorkerId) {
  const slot = await getSlotForWorker(interaction.guild.id, workerId);
  if (!slot || (slot.status !== 'playing' && slot.status !== 'paused') || !slot.trackTitle) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Start playback on Player ${workerId} first.`, true),
    );
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const lyrics = await fetchLyricsForSlot({
      guildId: interaction.guild.id,
      workerId,
      title: slot.trackTitle,
      artist: slot.trackAuthor ?? 'Unknown',
      album: slot.trackAlbum,
      durationMs: slot.durationMs,
    });

    if (!lyrics.syncedLines.length) {
      await interaction.editReply(
        buildSimpleReply(
          `${icons.cross} Live sync unavailable for **${slot.trackTitle}**. Try Current Lyrics.`,
          true,
        ),
      );
      return;
    }

    endLiveLyricsSession(interaction.user.id);

    const activeIndex = findActiveLineIndex(lyrics.syncedLines, slot.positionMs);
    const window = buildLyricsWindow(lyrics.syncedLines, activeIndex);
    const embed = formatLiveEmbed(slot, window);

    await interaction.editReply({
      embeds: [embed],
      components: liveComponents(workerId),
    });

    const session: LiveSession = {
      guildId: interaction.guild.id,
      workerId,
      userId: interaction.user.id,
      lines: lyrics.syncedLines,
      trackSignature: lyrics.trackSignature,
      interactionToken: interaction.token,
      applicationId: interaction.applicationId,
      frozen: slot.paused,
      lastPositionMs: slot.positionMs,
      interval: setInterval(() => {
        void tickLiveLyrics(interaction.user.id);
      }, 2000),
    };

    sessions.set(sessionKey(interaction.user.id), session);
  } catch {
    await interaction.editReply(
      buildSimpleReply(`${icons.cross} Could not start live lyrics.`, true),
    );
  }
}

async function tickLiveLyrics(userId: string) {
  const session = sessions.get(sessionKey(userId));
  if (!session) return;

  const slot = await getSlotForWorker(session.guildId, session.workerId);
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
  const window = buildLyricsWindow(session.lines, activeIndex);
  const embed = formatLiveEmbed(slot, window);

  await editLiveMessage(session, embed);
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

export function shutdownLiveLyrics() {
  for (const userId of sessions.keys()) endLiveLyricsSession(userId);
}
