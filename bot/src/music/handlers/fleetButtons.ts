import { MessageFlags } from 'discord.js';

import { isUnknownInteractionError, safeDeferReply, safeDeferUpdate } from '@/music/slashRespond';

import { isFleetMode, isManagerBot } from '@/config/botRole';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { getWorkerForMember } from '@/music/fleet/assign';
import { getFleetState } from '@/music/fleet/state';
import { fleetControl } from '@/music/fleet/router';
import { syncFleetPlayingUi, syncFleetPanelIdle } from '@/music/fleet/syncFleetPlayingUi';
import { refreshVolumeMusicards } from '@/music/refreshVolumeMusicards';
import { isSlotControllable } from '@/music/fleet/masterPanel';
import type { WorkerId } from '@/music/fleet/types';
import { playerLabel } from '@/music/fleet/guildWorkers';
import { buildPlaylistSelectRow } from '@/music/ui/buildPlaylistUI';
import { closeLiveLyrics, startLiveLyrics } from '@/music/lyrics/liveLyrics';
import { showCurrentLyrics, showCurrentLyricsEmbed } from '@/music/lyrics/currentLyrics';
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
      error: buildSimpleReply(
        `${icons.cross} ${playerLabel(workerId)} is not in a voice channel.`,
        true,
      ),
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

  const slot = await getWorkerForMember(interaction.guild.id, voiceChannelId, interaction.client);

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

async function replyFleetError(interaction: any, payload: any, deferred: boolean) {
  if (deferred) {
    await interaction.followUp(payload).catch(() => null);
    return;
  }
  await interaction.reply(payload).catch(() => null);
}

export async function handleFleetMusicButton(interaction: any) {
  if (!isManagerBot() || !isFleetMode()) return false;

  const id = interaction.customId;
  if (!id.startsWith('music:')) return false;

  if (id.startsWith('music:fleet:')) {
    const action = id.slice('music:fleet:'.length);
    if (action === 'features') return false;

    if (action === 'playlist') {
      const deferred = await safeDeferReply(interaction, { flags: MessageFlags.Ephemeral });
      const resolved = await resolveFleetWorkerForInteraction(interaction);
      if (!resolved.ok) {
        if (deferred) {
          await interaction.editReply(resolved.error);
        } else {
          await interaction.reply(resolved.error).catch(() => null);
        }
        return true;
      }

      const { slot } = resolved;
      if (!slot?.trackTitle) {
        const payload = buildSimpleReply(
          `${icons.cross} Nothing is playing in your voice channel.`,
          true,
        );
        if (deferred) await interaction.editReply(payload);
        else await interaction.reply(payload).catch(() => null);
        return true;
      }

      const selectRow = await buildPlaylistSelectRow(interaction.user.id);
      if (!selectRow) {
        const payload = {
          content: `${icons.music} Create a playlist first with \`/playlist create <name>\`.`,
          flags: MessageFlags.Ephemeral,
        };
        if (deferred) await interaction.editReply(payload);
        else await interaction.reply(payload).catch(() => null);
        return true;
      }

      const payload = {
        content: `${icons.music} Add **${slot.trackTitle}** to a playlist:`,
        components: [selectRow],
        flags: MessageFlags.Ephemeral,
      };
      if (deferred) await interaction.editReply(payload);
      else await interaction.reply(payload).catch(() => null);
      return true;
    }

    if (action === 'queue' || action === 'favorite' || action.startsWith('queue:page:')) {
      const isQueuePage = action.startsWith('queue:page:');
      const queuePage = isQueuePage ? Math.max(0, parseInt(action.split(':')[2] ?? '0', 10)) : 0;
      const baseAction = isQueuePage ? 'queue' : action;

      const deferred = isQueuePage
        ? await safeDeferUpdate(interaction)
        : await safeDeferReply(interaction, { flags: MessageFlags.Ephemeral });

      const resolved = await resolveFleetWorkerForInteraction(interaction);
      if (!resolved.ok) {
        if (deferred && isQueuePage) {
          await interaction.followUp(resolved.error).catch(() => null);
        } else if (deferred) {
          await interaction.editReply(resolved.error);
        } else {
          await interaction.reply(resolved.error).catch(() => null);
        }
        return true;
      }

      const { workerId } = resolved;
      const result = await fleetControl({
        guildId: interaction.guild.id,
        workerId,
        action: baseAction,
        userId: interaction.user.id,
        extra: isQueuePage ? { page: queuePage } : undefined,
        waitForReply: true,
        client: interaction.client,
      });

      if (!result?.ok) {
        if (deferred) {
          await interaction.editReply(
            buildSimpleReply(result?.error ?? `${icons.cross} Action failed.`, true),
          );
        }
        return true;
      }

      if (baseAction === 'queue' && result.data) {
        if (deferred) await interaction.editReply(result.data as any);
        return true;
      }

      if (deferred) {
        await interaction.editReply({
          content: result.message ?? `${icons.music} Done.`,
          flags: MessageFlags.Ephemeral,
        });
      }
      return true;
    }

    const deferred = await safeDeferUpdate(interaction);
    const resolved = await resolveFleetWorkerForInteraction(interaction);
    if (!resolved.ok) {
      await replyFleetError(interaction, resolved.error, deferred);
      return true;
    }

    const { workerId, slot } = resolved;
    const fleetAction = resolveSharedAction(action, slot);

    await fleetControl({
      guildId: interaction.guild.id,
      workerId,
      action: fleetAction,
      userId: interaction.user.id,
      waitForReply: CONTROL_ACTIONS_AWAIT_STATE.has(fleetAction),
      client: interaction.client,
    });

    if (fleetAction === 'stop') {
      void syncFleetPanelIdle(interaction.client, interaction.guild.id, workerId).catch(() => null);
      return true;
    }

    const localPlayer =
      workerId === '0' && isManagerBot()
        ? getPlayer(interaction.client, interaction.guild.id)
        : undefined;

    if (fleetAction === 'voldown' || fleetAction === 'volup') {
      void refreshVolumeMusicards({
        client: interaction.client,
        guildId: interaction.guild.id,
        player: localPlayer,
        workerId,
        fleet: true,
      }).catch(() => null);
      return true;
    }

    void syncFleetPlayingUi(interaction.client, interaction.guild.id, {
      workerId,
      player: localPlayer,
      forceImage: fleetAction === 'skip' || fleetAction === 'previous' || fleetAction === 'replay',
    }).catch(() => null);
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
    const deferred = await safeDeferUpdate(interaction);
    if (!deferred && interaction.deferred === false && interaction.replied === false) return true;
    await showCurrentLyricsEmbed(interaction, workerId, page);
    return true;
  }

  if (action === 'playlist') {
    const deferred = await safeDeferReply(interaction, { flags: MessageFlags.Ephemeral });
    const state = await getFleetState(interaction.guild.id);
    const slot = state.slots.find((s) => s.workerId === workerId);
    if (!slot?.trackTitle) {
      const payload = buildSimpleReply(
        `${icons.cross} Nothing is playing on Player ${workerId}.`,
        true,
      );
      if (deferred) await interaction.editReply(payload);
      else await interaction.reply(payload).catch(() => null);
      return true;
    }

    const selectRow = await buildPlaylistSelectRow(interaction.user.id);
    if (!selectRow) {
      const payload = {
        content: `${icons.music} Create a playlist first with \`/playlist create <name>\`.`,
        flags: MessageFlags.Ephemeral,
      };
      if (deferred) await interaction.editReply(payload);
      else await interaction.reply(payload).catch(() => null);
      return true;
    }

    const payload = {
      content: `${icons.music} Add **${slot.trackTitle}** to a playlist:`,
      components: [selectRow],
      flags: MessageFlags.Ephemeral,
    };
    if (deferred) await interaction.editReply(payload);
    else await interaction.reply(payload).catch(() => null);
    return true;
  }

  if (action === 'queue' || action === 'favorite' || action.startsWith('queue:page:')) {
    const isQueuePage = action.startsWith('queue:page:');
    const queuePage = isQueuePage ? Math.max(0, parseInt(action.split(':')[2] ?? '0', 10)) : 0;
    const baseAction = isQueuePage ? 'queue' : action;

    const deferred = isQueuePage
      ? await safeDeferUpdate(interaction)
      : await safeDeferReply(interaction, { flags: MessageFlags.Ephemeral });

    const voiceCheck = await assertSameVoiceAsSlot(interaction, workerId);
    if (!voiceCheck.ok) {
      if (deferred && isQueuePage) {
        await interaction.followUp(voiceCheck.error).catch(() => null);
      } else if (deferred) {
        await interaction.editReply(voiceCheck.error);
      } else {
        await interaction.reply(voiceCheck.error).catch(() => null);
      }
      return true;
    }

    const result = await fleetControl({
      guildId: interaction.guild.id,
      workerId,
      action: baseAction,
      userId: interaction.user.id,
      extra: isQueuePage ? { page: queuePage } : undefined,
      waitForReply: true,
      client: interaction.client,
    });

    if (!result?.ok) {
      if (deferred) {
        await interaction.editReply(
          buildSimpleReply(result?.error ?? `${icons.cross} Action failed.`, true),
        );
      }
      return true;
    }

    if (baseAction === 'queue' && result.data) {
      if (deferred) await interaction.editReply(result.data as any);
      return true;
    }

    if (deferred) {
      await interaction.editReply({
        content: result.message ?? `${icons.music} Done.`,
        flags: MessageFlags.Ephemeral,
      });
    }
    return true;
  }

  const deferred = await safeDeferUpdate(interaction);
  const voiceCheck = await assertSameVoiceAsSlot(interaction, workerId);
  if (!voiceCheck.ok) {
    await replyFleetError(interaction, voiceCheck.error, deferred);
    return true;
  }

  await fleetControl({
    guildId: interaction.guild.id,
    workerId,
    action,
    userId: interaction.user.id,
    waitForReply: CONTROL_ACTIONS_AWAIT_STATE.has(action),
    client: interaction.client,
  });

  if (action === 'stop') {
    void syncFleetPanelIdle(interaction.client, interaction.guild.id, workerId).catch(() => null);
    return true;
  }

  const localPlayer =
    workerId === '0' && isManagerBot()
      ? getPlayer(interaction.client, interaction.guild.id)
      : undefined;

  if (action === 'voldown' || action === 'volup') {
    void refreshVolumeMusicards({
      client: interaction.client,
      guildId: interaction.guild.id,
      player: localPlayer,
      workerId,
      fleet: true,
    }).catch(() => null);
    return true;
  }

  void syncFleetPlayingUi(interaction.client, interaction.guild.id, {
    workerId,
    player: localPlayer,
    forceImage: action === 'skip' || action === 'previous' || action === 'replay',
  }).catch(() => null);
  return true;
}

export async function handleFleetMusicSelect(interaction: any) {
  if (!isManagerBot() || !isFleetMode()) return false;

  const id = interaction.customId;

  if (id === 'music:fleet:features') {
    const deferred = await safeDeferUpdate(interaction);
    const resolved = await resolveFleetWorkerForInteraction(interaction);
    if (!resolved.ok) {
      await replyFleetError(interaction, resolved.error, deferred);
      return true;
    }

    const { workerId } = resolved;
    const feature = interaction.values[0];
    const state = await getFleetState(interaction.guild.id);
    const slot = state.slots.find((s) => s.workerId === workerId);

    if (!isSlotControllable(slot)) {
      await replyFleetError(
        interaction,
        buildSimpleReply(
          `${icons.cross} ${playerLabel(workerId)} has nothing playing in your voice channel.`,
          true,
        ),
        deferred,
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
