import { MessageFlags } from 'discord.js';

import { isFleetMode, isManagerBot } from '@/config/botRole';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { getWorkerForMember } from '@/music/fleet/assign';
import { getFleetState } from '@/music/fleet/state';
import { fleetControl } from '@/music/fleet/router';
import { syncFleetPlayingUi } from '@/music/fleet/syncFleetPlayingUi';
import { isSlotControllable } from '@/music/fleet/masterPanel';
import type { WorkerId } from '@/music/fleet/types';
import { playerLabel } from '@/music/fleet/guildWorkers';
import { buildPlaylistSelectRow } from '@/music/ui/buildPlaylistUI';
import { closeLiveLyrics, startLiveLyrics } from '@/music/lyrics/liveLyrics';
import {
  showCurrentLyrics,
  showCurrentLyricsEmbed,
} from '@/music/lyrics/currentLyrics';
import { resolveLyricsWorkerId } from '@/music/lyrics/resolveLyricsWorker';
import { getPlayer } from '@/music/utils';

const CONTROL_ACTIONS_AWAIT_STATE = new Set([
  'pause',
  'resume',
  'loop',
  'voldown',
  'volup',
  'shuffle',
  'stop',
]);

function parseFleetButtonId(id: string): { workerId: WorkerId; action: string } | null {
  const parts = id.split(':');
  if (parts.length < 3 || parts[0] !== 'music') return null;
  const workerId = parts[1] as WorkerId;
  if (workerId !== '0' && workerId !== '1' && workerId !== '2' && workerId !== '3') return null;
  return { workerId, action: parts.slice(2).join(':') };
}

async function assertSameVoiceAsSlot(interaction: any, workerId: WorkerId) {
  const state = await getFleetState(interaction.guild.id);
  const slot = state.slots.find((s) => s.workerId === workerId);
  if (!slot?.voiceChannelId) {
    return {
      ok: false as const,
      error: buildSimpleReply(`${icons.cross} ${playerLabel(workerId)} is not in a voice channel.`, true),
    };
  }

  if (interaction.member.voice?.channelId !== slot.voiceChannelId) {
    return {
      ok: false as const,
      error: buildSimpleReply(
        `${icons.cross} Join **${slot.voiceChannelName ?? 'the player voice channel'}** to control ${playerLabel(workerId)}.`,
        true,
      ),
    };
  }

  return { ok: true as const, slot };
}

async function resolveFleetWorkerForInteraction(interaction: any) {
  const voiceChannelId = interaction.member?.voice?.channelId;
  if (!voiceChannelId) {
    return {
      ok: false as const,
      error: buildSimpleReply(
        `${icons.cross} Join a voice channel to control a music player.`,
        true,
      ),
    };
  }

  const slot = await getWorkerForMember(
    interaction.guild.id,
    voiceChannelId,
    interaction.client,
  );

  if (!slot) {
    return {
      ok: false as const,
      error: buildSimpleReply(
        `${icons.cross} No music player in your voice channel. Play a song there first.`,
        true,
      ),
    };
  }

  return { ok: true as const, workerId: slot.workerId as WorkerId, slot };
}

function resolveSharedAction(action: string, slot: { paused?: boolean }) {
  if (action === 'pause' && slot.paused) return 'resume';
  return action;
}

export async function handleFleetMusicButton(interaction: any) {
  if (!isManagerBot() || !isFleetMode()) return false;

  const id = interaction.customId;
  if (!id.startsWith('music:')) return false;

  if (id.startsWith('music:fleet:')) {
    const action = id.slice('music:fleet:'.length);
    if (action === 'features') return false;

    const resolved = await resolveFleetWorkerForInteraction(interaction);
    if (!resolved.ok) {
      await interaction.reply(resolved.error);
      return true;
    }

    const { workerId, slot } = resolved;
    const fleetAction = resolveSharedAction(action, slot);

    if (fleetAction === 'playlist') {
      if (!slot?.trackTitle) {
        await interaction.reply(
          buildSimpleReply(`${icons.cross} Nothing is playing in your voice channel.`, true),
        );
        return true;
      }

      const selectRow = await buildPlaylistSelectRow(interaction.user.id);
      if (!selectRow) {
        await interaction.reply({
          content: `${icons.music} Create a playlist first with \`/playlist create <name>\`.`,
          flags: MessageFlags.Ephemeral,
        });
        return true;
      }

      await interaction.reply({
        content: `${icons.music} Add **${slot.trackTitle}** to a playlist:`,
        components: [selectRow],
        flags: MessageFlags.Ephemeral,
      });
      return true;
    }

    if (fleetAction === 'queue' || fleetAction === 'favorite') {
      await interaction.deferReply({ ephemeral: true });
      const result = await fleetControl({
        guildId: interaction.guild.id,
        workerId,
        action: fleetAction,
        userId: interaction.user.id,
        waitForReply: true,
        client: interaction.client,
      });

      if (!result?.ok) {
        await interaction.editReply(
          buildSimpleReply(result?.error ?? `${icons.cross} Action failed.`, true),
        );
        return true;
      }

      if (fleetAction === 'queue' && result.data) {
        await interaction.editReply(result.data as any);
        return true;
      }

      await interaction.editReply({
        content: result.message ?? `${icons.music} Done.`,
        flags: MessageFlags.Ephemeral,
      });
      return true;
    }

    await interaction.deferUpdate();

    await fleetControl({
      guildId: interaction.guild.id,
      workerId,
      action: fleetAction,
      userId: interaction.user.id,
      waitForReply: CONTROL_ACTIONS_AWAIT_STATE.has(fleetAction),
      client: interaction.client,
    });

    const localPlayer =
      workerId === '0' && isManagerBot()
        ? getPlayer(interaction.client, interaction.guild.id)
        : undefined;

    await syncFleetPlayingUi(interaction.client, interaction.guild.id, {
      workerId,
      player: localPlayer,
      forceImage:
        fleetAction === 'skip' ||
        fleetAction === 'previous' ||
        fleetAction === 'replay' ||
        fleetAction === 'stop',
    });
    return true;
  }

  const parsed = parseFleetButtonId(id);
  if (!parsed) return false;

  const { workerId, action } = parsed;

  if (action === 'lyrics:close') {
    await closeLiveLyrics(interaction);
    return true;
  }

  if (action.startsWith('lyrics:page:')) {
    const page = Number(action.split(':')[2] ?? '0');
    await interaction.deferUpdate();
    await showCurrentLyricsEmbed(interaction, workerId, page);
    return true;
  }

  if (action === 'playlist') {
    const state = await getFleetState(interaction.guild.id);
    const slot = state.slots.find((s) => s.workerId === workerId);
    if (!slot?.trackTitle) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Nothing is playing on Player ${workerId}.`, true),
      );
      return true;
    }

    const selectRow = await buildPlaylistSelectRow(interaction.user.id);
    if (!selectRow) {
      await interaction.reply({
        content: `${icons.music} Create a playlist first with \`/playlist create <name>\`.`,
        flags: MessageFlags.Ephemeral,
      });
      return true;
    }

    await interaction.reply({
      content: `${icons.music} Add **${slot.trackTitle}** to a playlist:`,
      components: [selectRow],
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  const voiceCheck = await assertSameVoiceAsSlot(interaction, workerId);
  if (!voiceCheck.ok) {
    await interaction.reply(voiceCheck.error);
    return true;
  }

  if (action === 'queue' || action === 'favorite') {
    await interaction.deferReply({ ephemeral: true });
    const result = await fleetControl({
      guildId: interaction.guild.id,
      workerId,
      action,
      userId: interaction.user.id,
      waitForReply: true,
      client: interaction.client,
    });

    if (!result?.ok) {
      await interaction.editReply(
        buildSimpleReply(result?.error ?? `${icons.cross} Action failed.`, true),
      );
      return true;
    }

    if (action === 'queue' && result.data) {
      await interaction.editReply(result.data as any);
      return true;
    }

    await interaction.editReply({
      content: result.message ?? `${icons.music} Done.`,
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  await interaction.deferUpdate();

  await fleetControl({
    guildId: interaction.guild.id,
    workerId,
    action,
    userId: interaction.user.id,
    waitForReply: CONTROL_ACTIONS_AWAIT_STATE.has(action),
    client: interaction.client,
  });

  const localPlayer =
    workerId === '0' && isManagerBot()
      ? getPlayer(interaction.client, interaction.guild.id)
      : undefined;

  await syncFleetPlayingUi(interaction.client, interaction.guild.id, {
    workerId,
    player: localPlayer,
    forceImage: action === 'skip' || action === 'previous' || action === 'replay' || action === 'stop',
  });
  return true;
}

export async function handleFleetMusicSelect(interaction: any) {
  if (!isManagerBot() || !isFleetMode()) return false;

  const id = interaction.customId;

  if (id === 'music:fleet:features') {
    const resolved = await resolveFleetWorkerForInteraction(interaction);
    if (!resolved.ok) {
      await interaction.reply(resolved.error);
      return true;
    }

    const { workerId } = resolved;
    const feature = interaction.values[0];
    const state = await getFleetState(interaction.guild.id);
    const slot = state.slots.find((s) => s.workerId === workerId);

    if (!isSlotControllable(slot)) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} ${playerLabel(workerId)} has nothing playing in your voice channel.`,
          true,
        ),
      );
      return true;
    }

    if (feature === 'current') {
      await showCurrentLyrics(interaction, workerId);
      return true;
    }

    if (feature === 'live') {
      await startLiveLyrics(interaction, workerId);
      return true;
    }

    return false;
  }

  const match = id.match(/^music:(\d):features$/);
  if (!match) return false;

  const workerId = match[1] as WorkerId;
  const feature = interaction.values[0];

  const state = await getFleetState(interaction.guild.id);
  const slot = state.slots.find((s) => s.workerId === workerId);
  if (!isSlotControllable(slot)) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Player ${workerId} has nothing playing.`, true),
    );
    return true;
  }

  if (feature === 'current') {
    await showCurrentLyrics(interaction, workerId);
    return true;
  }

  if (feature === 'live') {
    await startLiveLyrics(interaction, workerId);
    return true;
  }

  return false;
}

export async function handleFleetLyricsCommand(interaction: any) {
  const mode = interaction.options.getString('mode', true);
  const playerOpt = interaction.options.getString('player') as WorkerId | null;
  const workerId = await resolveLyricsWorkerId(
    interaction.client,
    interaction.guild.id,
    interaction.member,
    playerOpt,
  );

  if (mode === 'live') {
    await startLiveLyrics(interaction, workerId);
    return;
  }

  await showCurrentLyrics(interaction, workerId);
}
