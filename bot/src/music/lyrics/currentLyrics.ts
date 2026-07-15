import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { fetchLyricsForSlot } from '@/music/lyrics/fetchLyricsForTrack';
import { beginLyricsResponse } from '@/music/lyrics/lyricsRespond';
import type { WorkerId } from '@/music/fleet/types';
import { getLyricsSlot } from '@/music/lyrics/resolveLyricsWorker';
import { playerLabel } from '@/music/fleet/guildWorkers';

const PAGE_SIZE = 3500;

export async function showCurrentLyrics(interaction: any, workerId: WorkerId) {
  const { send, sendError } = await beginLyricsResponse(interaction);

  const slot = await getLyricsSlot(interaction.client, interaction.guild.id, workerId);
  if (!slot?.trackTitle) {
    await sendError(
      buildSimpleReply(`${icons.cross} Nothing is playing on ${playerLabel(workerId)}.`),
    );
    return;
  }

  try {
    await send(buildSimpleReply(`${icons.music} Fetching lyrics for **${slot.trackTitle}**…`));
  } catch {
    // continue
  }

  try {
    const lyrics = await fetchLyricsForSlot({
      guildId: interaction.guild.id,
      workerId,
      title: slot.trackTitle,
      artist: slot.trackAuthor ?? 'Unknown',
      album: slot.trackAlbum,
      durationMs: slot.durationMs,
    });

    const text = lyrics.plainLyrics?.trim();
    if (!text) {
      await send(
        buildSimpleReply(`${icons.cross} No lyrics found for **${slot.trackTitle}**.`),
      );
      return;
    }

    if (text.length <= 4000) {
      const embed = new EmbedBuilder()
        .setTitle(slot.trackTitle)
        .setDescription(text)
        .setFooter({ text: slot.trackAuthor ?? 'Unknown' });

      await send({ embeds: [embed], components: [] });
      return;
    }

    const page = text.slice(0, PAGE_SIZE);
    const embed = new EmbedBuilder()
      .setTitle(slot.trackTitle)
      .setDescription(page)
      .setFooter({ text: `Page 1 — ${slot.trackAuthor ?? 'Unknown'}` });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`music:${workerId}:lyrics:page:1`)
        .setLabel('Next page')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(text.length <= PAGE_SIZE),
    );

    await send({ embeds: [embed], components: [row] });
  } catch {
    await send(
      buildSimpleReply(`${icons.cross} Could not fetch lyrics right now.`),
    ).catch(() => null);
  }
}

export async function showCurrentLyricsEmbed(interaction: any, workerId: WorkerId, page = 0) {
  const slot = await getLyricsSlot(interaction.client, interaction.guild.id, workerId);
  if (!slot?.trackTitle) {
    const payload = buildSimpleReply(
      `${icons.cross} Nothing is playing on ${playerLabel(workerId)}.`,
    );
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(payload).catch(() => interaction.editReply(payload).catch(() => null));
    } else {
      await interaction.reply(payload);
    }
    return;
  }

  const lyrics = await fetchLyricsForSlot({
    guildId: interaction.guild.id,
    workerId,
    title: slot.trackTitle,
    artist: slot.trackAuthor ?? 'Unknown',
    album: slot.trackAlbum,
    durationMs: slot.durationMs,
  });

  const text = lyrics.plainLyrics ?? '';
  const start = page * PAGE_SIZE;
  const chunk = text.slice(start, start + PAGE_SIZE);

  const embed = new EmbedBuilder()
    .setTitle(slot.trackTitle)
    .setDescription(chunk || 'No lyrics available.')
    .setFooter({ text: `Page ${page + 1} — ${slot.trackAuthor ?? 'Unknown'}` });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`music:${workerId}:lyrics:page:${Math.max(0, page - 1)}`)
      .setLabel('Previous')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page <= 0),
    new ButtonBuilder()
      .setCustomId(`music:${workerId}:lyrics:page:${page + 1}`)
      .setLabel('Next')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(start + PAGE_SIZE >= text.length),
  );

  const payload = { embeds: [embed], components: [row] };
  if (interaction.deferred || interaction.replied) {
    // Page buttons use deferUpdate — update the same lyrics message.
    await interaction.editReply(payload).catch(async () => {
      await interaction.message?.edit?.(payload).catch(() => null);
    });
  } else {
    await interaction.reply(payload);
  }
}
