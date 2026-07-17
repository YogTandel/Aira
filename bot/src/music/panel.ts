import { AttachmentBuilder, EmbedBuilder } from 'discord.js';

import { buildNowPlayingControlsOnly, buildNowPlayingEditPayload, buildNowPlayingPayload } from '@/commands/music/ui/buildNowPlayingUI';
import { deployMasterPanel } from '@/music/fleet/masterPanel';
import {
  hasMusicPanel,
  getMusicSettings,
  setMusicPanel,
  isFleetMusicPanel,
  invalidateMusicSettingsCache,
} from '@/music/db/musicDb';
import { renderMusicCard } from '@/music/musicardRender';
import { getPlayerControlState } from '@/music/playerControls';
import { buildIdleMusicControlRows } from '@/music/ui/buildMusicControls';
import {
  cacheMusicard,
  getCachedMusicard,
  renderNowPlayingCard,
  resolveMusicardBuffer,
  syncNowPlayingMessage,
} from '@/music/nowPlayingCard';
import { getPlayer } from '@/music/utils';
import { getBotAvatar, getBotProfile } from '@/utils/getBotProfile';
import { logger } from '@/utils/logger';

export const MUSIC_PANEL_CHANNEL_NAME = 'aira-music';

const CARD_FILENAME = 'nowplaying.png';
const standardPanelLocks = new Map<string, Promise<boolean>>();

function musicardAttachment(musicard: Buffer) {
  return new AttachmentBuilder(musicard, { name: CARD_FILENAME });
}

/** Fleet-style image-only embed so Discord reliably replaces the card art. */
function musicardEmbedParts(musicard: Buffer) {
  return {
    content: null as null,
    embeds: [new EmbedBuilder().setImage(`attachment://${CARD_FILENAME}`)],
    files: [musicardAttachment(musicard)],
    attachments: [] as [],
  };
}

function trackKeyFor(player: any, track: any, messageId?: string | null) {
  const id = track?.info?.identifier ?? track?.info?.uri ?? track?.info?.title ?? '';
  return `${messageId ?? player?.message?.id ?? ''}:${id}`;
}

async function withStandardPanelLock(guildId: string, run: () => Promise<boolean>) {
  const prev = standardPanelLocks.get(guildId);
  const promise = (async () => {
    if (prev) await prev.catch(() => false);
    return run();
  })();

  standardPanelLocks.set(guildId, promise);
  try {
    return await promise;
  } finally {
    if (standardPanelLocks.get(guildId) === promise) {
      standardPanelLocks.delete(guildId);
    }
  }
}

export async function renderFleetIdlePanelCard(client: any, guildId: string) {
  const { theme, mode } = await getMusicSettings(guildId);
  const profile = await getBotProfile(guildId);
  const guild = client.guilds.cache.get(guildId);
  const albumArt = getBotAvatar(client, profile, guild);

  return renderMusicCard(
    theme,
    {
      trackName: 'Drop a song here',
      artistName: 'Choose a player above · then send a song or link',
      albumArt,
      timeStart: '0:00',
      timeEnd: '0:00',
      progressBar: 0,
      volumeBar: 100,
    },
    mode,
  );
}

export async function renderIdlePanelCard(client: any, guildId: string) {
  const { theme, mode } = await getMusicSettings(guildId);
  const profile = await getBotProfile(guildId);
  const guild = client.guilds.cache.get(guildId);
  const albumArt = getBotAvatar(client, profile, guild);

  return renderMusicCard(
    theme,
    {
      trackName: 'Drop a song here',
      artistName: 'Type a song name or link in this channel',
      albumArt,
      timeStart: '0:00',
      timeEnd: '0:00',
      progressBar: 0,
      volumeBar: 100,
    },
    mode,
  );
}

export function buildIdlePanelPayload(musicard: Buffer) {
  return {
    ...musicardEmbedParts(musicard),
    components: buildIdleMusicControlRows(),
  };
}

export function buildIdlePanelEditPayload(musicard: Buffer) {
  return {
    ...musicardEmbedParts(musicard),
    components: buildIdleMusicControlRows(),
  };
}

export async function fetchPanelMessage(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (!settings.panelChannelId || !settings.panelMessageId) return null;

  const channel = await client.channels.fetch(settings.panelChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return null;

  return channel.messages.fetch(settings.panelMessageId).catch(() => null);
}

/** Delete previously stored panel message(s) outside the current channel. */
export async function deleteStalePanelMessages(client: any, guildId: string, keepChannelId: string) {
  const settings = await getMusicSettings(guildId);
  const ids = new Set<string>();
  if (settings.panelMessageId) ids.add(settings.panelMessageId);

  try {
    for (const id of Object.values(settings.panelMessageIds ?? {})) {
      if (id) ids.add(String(id));
    }
  } catch {
    // ignore
  }

  if (!ids.size) return;

  const channelIds = new Set<string>();
  if (settings.panelChannelId && settings.panelChannelId !== keepChannelId) {
    channelIds.add(settings.panelChannelId);
  }

  for (const channelId of channelIds) {
    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel?.messages) continue;
    for (const messageId of ids) {
      await channel.messages.delete(messageId).catch(() => null);
    }
  }
}

export async function syncPanelIdle(client: any, guildId: string) {
  return withStandardPanelLock(guildId, async () => {
    const settings = await getMusicSettings(guildId);
    if (isFleetMusicPanel(settings)) {
      const { syncAllFleetPanelsIdle } = await import('@/music/fleet/syncFleetPlayingUi');
      return Boolean(await syncAllFleetPanelsIdle(client, guildId));
    }

    // Never paint idle over a live track (idle/playing race).
    const player = getPlayer(client, guildId);
    if (player?.current && (player.playing || player.paused)) {
      return syncPanelPlayingUnlocked(player, client, player.current);
    }

    const message = await fetchPanelMessage(client, guildId);
    if (!message) return false;

    const musicard = await renderIdlePanelCard(client, guildId);
    try {
      await message.edit(buildIdlePanelEditPayload(musicard));
      cacheMusicard(message.id, musicard);
      if (player) player._standardPanelTrackKey = undefined;
      return true;
    } catch (err) {
      logger.warn(`[Music] idle panel edit failed for ${guildId}, resending:`, err);
      const channel = message.channel;
      await message.delete().catch(() => null);
      const sent = await channel.send(buildIdlePanelPayload(musicard));
      cacheMusicard(sent.id, musicard);
      await setMusicPanel(guildId, channel.id, sent.id, 'standard');
      if (player) {
        player.message = sent;
        player._standardPanelTrackKey = undefined;
      }
      return true;
    }
  });
}

async function syncPanelPlayingUnlocked(player: any, client: any, track?: any) {
  await invalidateMusicSettingsCache(player.guildId);
  const settings = await getMusicSettings(player.guildId);
  if (!hasMusicPanel(settings)) return false;

  if (isFleetMusicPanel(settings)) {
    const { renderUnifiedFleetPanel } = await import('@/music/fleet/masterPanel');
    const result = await renderUnifiedFleetPanel(client, player.guildId);
    return Boolean(result?.ok);
  }

  const activeTrack = track ?? player.current;
  if (!activeTrack) return false;

  let message = await fetchPanelMessage(client, player.guildId);
  const musicard = await renderNowPlayingCard(player, activeTrack);
  const editPayload = buildNowPlayingEditPayload(musicard, player);
  const sendPayload = buildNowPlayingPayload(musicard, player);

  if (message) {
    try {
      await message.edit(editPayload);
      cacheMusicard(message.id, musicard);
      player.message = message;
      player._standardPanelTrackKey = trackKeyFor(player, activeTrack, message.id);
      logger.info(`[Music] standard panel → playing (${player.guildId})`);
      return true;
    } catch (err) {
      logger.warn(`[Music] panel edit failed for ${player.guildId}, resending card:`, err);
      const channel = message.channel;
      await message.delete().catch(() => null);

      const sent = await channel.send(sendPayload);
      cacheMusicard(sent.id, musicard);
      await setMusicPanel(player.guildId, channel.id, sent.id, 'standard');
      player.message = sent;
      player._standardPanelTrackKey = trackKeyFor(player, activeTrack, sent.id);
      logger.info(`[Music] standard panel resent → playing (${player.guildId})`);
      return true;
    }
  }

  if (!settings.panelChannelId) return false;
  const channel = await client.channels.fetch(settings.panelChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return false;

  const sent = await channel.send(sendPayload);
  cacheMusicard(sent.id, musicard);
  await setMusicPanel(player.guildId, channel.id, sent.id, 'standard');
  player.message = sent;
  player._standardPanelTrackKey = trackKeyFor(player, activeTrack, sent.id);
  logger.info(`[Music] standard panel created → playing (${player.guildId})`);
  return true;
}

/**
 * Replace the standard setup card with the now-playing musicard (fleet-style embed).
 */
export async function syncPanelPlaying(player: any, client: any, track?: any) {
  return withStandardPanelLock(player.guildId, () =>
    syncPanelPlayingUnlocked(player, client, track),
  );
}

/** If audio is playing but the setup card is still idle, force a refresh (playerUpdate safety net). */
export async function ensureStandardPanelPlaying(client: any, player: any) {
  if (!player?.current || (!player.playing && !player.paused)) return false;

  const settings = await getMusicSettings(player.guildId);
  if (!hasMusicPanel(settings) || isFleetMusicPanel(settings)) return false;

  const expected = trackKeyFor(player, player.current, settings.panelMessageId);
  if (player._standardPanelTrackKey === expected) return true;

  return syncPanelPlaying(player, client, player.current);
}

/**
 * Update a standard (non-fleet) setup panel from a fleet worker slot.
 * Needed when fleet mode routes playback to workers — manager never gets trackStart.
 */
export async function syncStandardPanelFromSlot(
  client: any,
  guildId: string,
  slot: {
    workerId?: string;
    status: string;
    trackTitle: string | null;
    trackAuthor: string | null;
    trackArtUrl: string | null;
    positionMs: number;
    durationMs: number;
    paused: boolean;
    loop: string;
    volume: number;
  },
) {
  return withStandardPanelLock(guildId, async () => {
    const settings = await getMusicSettings(guildId);
    if (!hasMusicPanel(settings) || isFleetMusicPanel(settings)) return false;

    const isIdle = slot.status === 'idle' || !slot.trackTitle;
    if (isIdle) {
      const localPlayer = getPlayer(client, guildId);
      if (localPlayer?.current || localPlayer?.playing || localPlayer?.paused) {
        return syncPanelPlayingUnlocked(localPlayer, client, localPlayer.current);
      }

      const { getFleetState } = await import('@/music/fleet/state');
      const state = await getFleetState(guildId);
      const otherActive = state.slots.find(
        (s) =>
          s.workerId !== slot.workerId &&
          s.trackTitle &&
          (s.status === 'playing' || s.status === 'paused'),
      );
      if (otherActive) {
        return syncStandardPanelFromSlotUnlocked(client, guildId, otherActive, settings);
      }

      const message = await fetchPanelMessage(client, guildId);
      if (!message) return false;
      const musicard = await renderIdlePanelCard(client, guildId);
      await message.edit(buildIdlePanelEditPayload(musicard));
      cacheMusicard(message.id, musicard);
      return true;
    }

    return syncStandardPanelFromSlotUnlocked(client, guildId, slot, settings);
  });
}

async function syncStandardPanelFromSlotUnlocked(
  client: any,
  guildId: string,
  slot: {
    workerId?: string;
    status: string;
    trackTitle: string | null;
    trackAuthor: string | null;
    trackArtUrl: string | null;
    positionMs: number;
    durationMs: number;
    paused: boolean;
    loop: string;
    volume: number;
  },
  settings: Awaited<ReturnType<typeof getMusicSettings>>,
) {
  const message = await fetchPanelMessage(client, guildId);
  if (!message) return false;

  const { theme, mode } = settings;
  const lengthMs = slot.durationMs || 0;
  const position = Math.max(0, slot.positionMs || 0);
  const progressPercent = lengthMs
    ? Math.min(100, Math.round((position / lengthMs) * 100))
    : 0;

  const { formatTrackTime } = await import('@/music/utils');
  const { normalizeAlbumArt } = await import('@/music/albumArt');
  const { normalizeLoopMode } = await import('@/music/playerControls');

  const musicard = await renderMusicCard(
    theme,
    {
      trackName: String(slot.trackTitle ?? 'Unknown Track'),
      artistName: String(slot.trackAuthor ?? 'Unknown Artist'),
      albumArt: normalizeAlbumArt(slot.trackArtUrl),
      timeStart: formatTrackTime(position),
      timeEnd: formatTrackTime(lengthMs),
      progressBar: progressPercent,
      volumeBar: slot.volume ?? 100,
    },
    mode,
  );

  const workerId = slot.workerId && ['0', '1', '2', '3'].includes(slot.workerId) ? slot.workerId : '0';
  const idPrefix = `music:${workerId}`;

  await message.edit(
    buildNowPlayingEditPayload(
      musicard,
      slot.paused,
      {
        kind: 'active',
        state: {
          paused: Boolean(slot.paused),
          volume: slot.volume ?? 100,
          loop: normalizeLoopMode(slot.loop),
          isAutoplay: false,
          activeFilter: null,
        },
      },
      idPrefix,
    ),
  );
  cacheMusicard(message.id, musicard);
  return true;
}

/** Keep panel and /play channel card in sync when either is updated. */
export async function mirrorPlayingViews(client: any, player: any, sourceMessage: any) {
  const settings = await getMusicSettings(player.guildId);
  if (!hasMusicPanel(settings)) return false;

  const panelMessage = await fetchPanelMessage(client, player.guildId);
  if (!panelMessage) return false;

  const musicard =
    getCachedMusicard(sourceMessage.id) ?? resolveMusicardBuffer(player, sourceMessage);
  const state = getPlayerControlState(player);
  const editPayload = musicard
    ? buildNowPlayingEditPayload(musicard, player, { kind: 'active', state })
    : buildNowPlayingControlsOnly({ kind: 'active', state }, player);

  const target =
    sourceMessage.id === panelMessage.id ? player.message : panelMessage;

  if (!target || target.id === sourceMessage.id) return false;

  await target.edit(editPayload);
  if (musicard) cacheMusicard(target.id, musicard);
  return true;
}

export async function createInitialPanelPayload(client: any, guildId: string) {
  const musicard = await renderIdlePanelCard(client, guildId);
  return { payload: buildIdlePanelPayload(musicard), musicard };
}

export async function purgePanelChannel(channel: any) {
  for (;;) {
    const batch = await channel.messages.fetch({ limit: 100 }).catch(() => null);
    if (!batch?.size) break;

    const deletable = batch.filter((m: any) => m.deletable);
    if (!deletable.size) break;

    await channel.bulkDelete(deletable, true).catch(async () => {
      for (const [, msg] of deletable) {
        await msg.delete().catch(() => null);
      }
    });

    if (batch.size < 100) break;
  }
}

/** Clear the panel channel and post a new idle panel message. */
export async function deployFreshPanel(client: any, guildId: string, channel: any) {
  await deleteStalePanelMessages(client, guildId, channel.id);
  await purgePanelChannel(channel);

  const player = getPlayer(client, guildId);
  if (player) {
    player._standardPanelTrackKey = undefined;
    player.message = undefined;
  }

  const { payload, musicard } = await createInitialPanelPayload(client, guildId);
  const message = await channel.send(payload);
  cacheMusicard(message.id, musicard);
  await setMusicPanel(guildId, channel.id, message.id, 'standard');

  // If music is already playing, flip the new card to now-playing immediately.
  if (player?.current && (player.playing || player.paused)) {
    player.textChannel = channel.id;
    player.message = message;
    await syncPanelPlaying(player, client, player.current).catch(() => null);
  }

  return message;
}

export async function redeployMusicPanel(client: any, guildId: string, channel: any) {
  const settings = await getMusicSettings(guildId);
  if (isFleetMusicPanel(settings)) {
    return deployMasterPanel(client, guildId, channel);
  }
  return deployFreshPanel(client, guildId, channel);
}

/** Re-bind active panel-mode player to the new panel message after a reset/setup. */
export async function rebindPlayerToPanel(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (!hasMusicPanel(settings) || !settings.panelChannelId) return false;

  const player = getPlayer(client, guildId);
  if (!player) return false;

  player.textChannel = settings.panelChannelId;
  player._standardPanelTrackKey = undefined;

  const panelMessage = await fetchPanelMessage(client, guildId);
  if (!panelMessage) return false;

  player.message = panelMessage;

  if (player.current && (player.playing || player.paused)) {
    await syncPanelPlaying(player, client, player.current);
  }

  return true;
}

/** Re-render the setup panel after theme/mode is saved. */
export async function refreshPanelForTheme(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (!hasMusicPanel(settings)) return false;

  if (isFleetMusicPanel(settings)) {
    const player = getPlayer(client, guildId);
    if (player?.current) {
      await syncPanelPlaying(player, client, player.current);
      return true;
    }
    const { syncAllFleetPanelsIdle } = await import('@/music/fleet/syncFleetPlayingUi');
    return syncAllFleetPanelsIdle(client, guildId);
  }

  const player = getPlayer(client, guildId);

  if (player?.current) {
    player._standardPanelTrackKey = undefined;
    await syncPanelPlaying(player, client, player.current);

    if (player.message && player.message.id !== settings.panelMessageId) {
      await syncNowPlayingMessage(player.message, player, { rerender: true }).catch(() => null);
    }

    return true;
  }

  return syncPanelIdle(client, guildId);
}

/** Re-render panel after customize profile changes (avatar/name). */
export async function refreshPanelForProfile(client: any, guildId: string) {
  return refreshPanelForTheme(client, guildId);
}
