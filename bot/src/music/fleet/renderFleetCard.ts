import { renderFleetIdlePanelCard } from '@/music/panel';
import { getFleetState } from '@/music/fleet/state';
import { buildFleetSlotFromPlayer } from '@/music/fleet/workerState';
import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { buildFleetControlRows } from '@/music/fleet/buildFleetControls';
import type { MusicPlayerControlState } from '@/music/playerControls';
import { normalizeAlbumArt } from '@/music/albumArt';
import { getMusicSettings } from '@/music/db/musicDb';
import { renderMusicCard } from '@/music/musicardRender';
import { formatTrackTime } from '@/music/utils';
import { getSlotPositionMs } from '@/music/playerPosition';
import { getBotAvatar, getBotProfile } from '@/utils/getBotProfile';
import { playerBotId, playerLabel } from '@/music/fleet/guildWorkers';
import { AttachmentBuilder, EmbedBuilder } from 'discord.js';

export function fleetSlotToControlState(slot: FleetSlot): MusicPlayerControlState {
  return {
    paused: slot.paused,
    volume: slot.volume,
    loop: (slot.loop as MusicPlayerControlState['loop']) ?? 'none',
    isAutoplay: false,
    activeFilter: null,
  };
}

export async function renderFleetSlotMusicard(
  client: any,
  guildId: string,
  slot: FleetSlot | undefined,
  options?: { multiplePlayers?: boolean; workerId?: WorkerId },
) {
  const workerId = options?.workerId ?? slot?.workerId;

  if (!slot?.trackTitle || (slot.status !== 'playing' && slot.status !== 'paused')) {
    if (workerId) {
      return renderFleetWorkerIdleCard(client, guildId, workerId);
    }
    if (options?.multiplePlayers) {
      return renderFleetIdlePanelCard(client, guildId);
    }
    const { renderIdlePanelCard } = await import('@/music/panel');
    return renderIdlePanelCard(client, guildId);
  }

  const { theme, mode } = await getMusicSettings(guildId);
  const profile = await getBotProfile(guildId);
  const guild = client.guilds.cache.get(guildId);
  const defaultArt = getBotAvatar(client, profile, guild);

  const lengthMs = slot.durationMs;
  const position = getSlotPositionMs(slot);
  const progressPercent = lengthMs
    ? Math.min(100, Math.round((position / lengthMs) * 100))
    : 0;

  return renderMusicCard(
    theme,
    {
      trackName: slot.trackTitle,
      artistName: slot.trackAuthor ?? 'Unknown Artist',
      albumArt: normalizeAlbumArt(slot.trackArtUrl) || defaultArt,
      timeStart: formatTrackTime(position),
      timeEnd: formatTrackTime(lengthMs),
      progressBar: progressPercent,
      volumeBar: slot.volume ?? 100,
    },
    mode,
  );
}

async function loadFleetSlot(guildId: string, workerId: WorkerId) {
  let state = await getFleetState(guildId);
  let slot = state.slots.find((s) => s.workerId === workerId);

  if (!slot?.trackTitle) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    state = await getFleetState(guildId);
    slot = state.slots.find((s) => s.workerId === workerId);
  }

  return slot;
}

/** Music card + fleet control rows for voice-channel text chat. */
export async function buildFleetVcCardPayload(
  client: any,
  guildId: string,
  workerId: WorkerId,
  player?: any,
) {
  // If a live player was passed but playback already stopped, never fall back to a
  // stale Redis slot — that re-posts a playing card with buttons after Stop.
  if (player && !(player.current && (player.playing || player.paused))) {
    return null;
  }

  const slot = player
    ? buildFleetSlotFromPlayer(workerId, guildId, client, player)
    : await loadFleetSlot(guildId, workerId);

  if (!slot?.trackTitle || (slot.status !== 'playing' && slot.status !== 'paused')) {
    return null;
  }

  const musicard = await renderFleetSlotMusicard(client, guildId, slot);
  const controlState = fleetSlotToControlState(slot);

  return {
    embeds: [new EmbedBuilder().setImage('attachment://nowplaying.png')],
    files: [new AttachmentBuilder(musicard, { name: 'nowplaying.png' })],
    attachments: [] as [],
    components: buildFleetControlRows(workerId, controlState, false),
  };
}

/** Music card + fleet control rows (same design as the single-bot now-playing message). */
export async function buildFleetPlayReplyPayload(
  client: any,
  guildId: string,
  workerId: WorkerId,
) {
  return buildFleetVcCardPayload(client, guildId, workerId);
}

export async function fetchFleetSlot(guildId: string, workerId: WorkerId) {
  return loadFleetSlot(guildId, workerId);
}

async function resolveWorkerAvatar(client: any, guildId: string, workerId: WorkerId) {
  const guild = client.guilds.cache.get(guildId);
  const botId = playerBotId(workerId);
  if (guild && botId) {
    const member = await guild.members.fetch(botId).catch(() => null);
    if (member) {
      return member.displayAvatarURL({ extension: 'png', size: 512 });
    }
  }

  const profile = await getBotProfile(guildId);
  return getBotAvatar(client, profile, guild);
}

export async function renderFleetWorkerIdleCard(
  client: any,
  guildId: string,
  workerId: WorkerId,
) {
  const { theme, mode } = await getMusicSettings(guildId);
  const albumArt = await resolveWorkerAvatar(client, guildId, workerId);

  return renderMusicCard(
    theme,
    {
      trackName: playerLabel(workerId),
      artistName: 'Ready for Requests · Type a song name or /play',
      albumArt,
      timeStart: '0:00',
      timeEnd: '0:00',
      progressBar: 0,
      volumeBar: 100,
    },
    mode,
  );
}

