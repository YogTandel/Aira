import type { Client } from 'discord.js';

import { db } from '@/db';
import { musicSettings } from '@/db/schema';
import { isManagerBot } from '@/config/botRole';
import { getMusicSettings, isFleetMusicPanel, hasMusicPanel } from '@/music/db/musicDb';
import { syncFleetPanelControlsOnly } from '@/music/fleet/syncFleetPlayingUi';
import { syncPanelIdle } from '@/music/panel';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import { destroyGuildPlayer } from '@/music/playerConnection';
import { logger } from '@/utils/logger';

let recoveryPromise: Promise<void> | null = null;
let musicBootComplete = false;

export function isMusicBootComplete() {
  return musicBootComplete;
}

export function isMusicSystemReady(client: any) {
  return musicBootComplete && getConnectedLavalinkNodes(client).length > 0;
}

export async function waitForMusicBoot(client: any, timeoutMs = 90_000) {
  await ensureMusicRecovery(client);

  if (isMusicSystemReady(client)) return true;

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (isMusicSystemReady(client)) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  return isMusicSystemReady(client);
}

export async function destroyAllMusicPlayers(client: any) {
  const riffy = client.riffy;
  if (!riffy?.players?.size) return 0;

  let count = 0;
  for (const [guildId] of riffy.players) {
    await destroyGuildPlayer(client, guildId);
    count++;
  }

  return count;
}

export async function disconnectBotFromAllVoiceChannels(client: Client<true>) {
  const tasks: Promise<void>[] = [];

  for (const guild of client.guilds.cache.values()) {
    const channel = guild.members.me?.voice?.channel;
    if (!channel) continue;

    tasks.push(
      guild.members.me!.voice.disconnect().then(() => undefined).catch(() => undefined),
    );
  }

  if (!tasks.length) return 0;

  await Promise.allSettled(tasks);
  return tasks.length;
}

async function resetAllMusicPanels(client: Client<true>) {
  const rows = await db.select().from(musicSettings);

  let count = 0;
  for (const row of rows) {
    if (!row.panelChannelId) continue;

    const settings = await getMusicSettings(row.guildId);
    if (!hasMusicPanel(settings) && !isFleetMusicPanel(settings)) continue;

    const ok = isFleetMusicPanel(settings)
      ? await syncFleetPanelControlsOnly(client, row.guildId).catch(() => false)
      : await syncPanelIdle(client, row.guildId).catch(() => false);
    if (ok) count++;
  }

  return count;
}

/**
 * After a deploy/restart, Discord may still show the bot in voice channels
 * across many guilds while Riffy/Lavalink sessions are gone. Reset everything.
 */
export async function recoverMusicAfterBoot(client: Client<true>) {
  musicBootComplete = false;

  const destroyed = await destroyAllMusicPlayers(client);
  const disconnected = await disconnectBotFromAllVoiceChannels(client);

  if (destroyed || disconnected) {
    logger.warn(
      `[Music] Boot recovery: cleared ${destroyed} player(s), left ${disconnected} voice channel(s)`,
    );
  }

  resetAllMusicPanels(client)
    .then((panels) => {
      if (panels > 0) {
        logger.info(`[Music] Reset ${panels} music panel(s) to idle after restart`);
      }
    })
    .catch((err) => logger.error('[Music] Panel reset after boot failed:', err));

  musicBootComplete = true;
  logger.info('[Music] Boot recovery complete — safe to accept playback');
}

export function ensureMusicRecovery(client: Client<true>) {
  if (!recoveryPromise) {
    recoveryPromise = recoverMusicAfterBoot(client).catch((err) => {
      logger.error('[Music] Boot recovery failed:', err);
      musicBootComplete = true;
    });
  }

  return recoveryPromise;
}

export async function shutdownAllMusicSessions(client: any) {
  await destroyAllMusicPlayers(client);

  if (client.isReady?.()) {
    await disconnectBotFromAllVoiceChannels(client as Client<true>).catch(() => undefined);
  }
}
