import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { fetchLyricsForSlot } from '@/music/lyrics/fetchLyricsForTrack';
import type { WorkerId } from '@/music/fleet/types';
import { getLyricsSlot } from '@/music/lyrics/resolveLyricsWorker';
import { playerLabel } from '@/music/fleet/guildWorkers';

const PAGE_SIZE = 3500;

export async function showCurrentLyrics(interaction: any, workerId: WorkerId) {
  const slot = await getLyricsSlot(interaction.client, interaction.guild.id, workerId);
  if (!slot?.trackTitle) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Nothing is playing on ${playerLabel(workerId)}.`),
    );
    return;
  }

  await interaction.deferReply();

  try {
    await interaction.editReply(
      buildSimpleReply(`${icons.music} Fetching lyrics for **${slot.trackTitle}**…`),
    );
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
      await interaction.editReply(
        buildSimpleReply(`${icons.cross} No lyrics found for **${slot.trackTitle}**.`),
      );
      return;
    }

    if (text.length <= 4000) {
      const embed = new EmbedBuilder()
        .setTitle(slot.trackTitle)
        .setDescription(text)
        .setFooter({ text: slot.trackAuthor ?? 'Unknown' });

      await interaction.editReply({ embeds: [embed], components: [] });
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

    await interaction.editReply({ embeds: [embed], components: [row] });
  } catch {
    await interaction.editReply(
      buildSimpleReply(`${icons.cross} Could not fetch lyrics right now.`),
    );
  }
}

export async function showCurrentLyricsEmbed(interaction: any, workerId: WorkerId, page = 0) {
  const slot = await getLyricsSlot(interaction.client, interaction.guild.id, workerId);
  if (!slot?.trackTitle) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Nothing is playing on ${playerLabel(workerId)}.`),
    );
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

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply({ embeds: [embed], components: [row] });
  } else {
    await interaction.reply({ embeds: [embed], components: [row] });
  }
}
