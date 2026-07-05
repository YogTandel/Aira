import Redis from 'ioredis';

import { isFleetMode, isManagerBot } from '@/config/botRole';
import { connectRedis, getRedis } from '@/lib/redis';
import { logger } from '@/utils/logger';
import { getMusicSettings, isFleetMusicPanel } from '@/music/db/musicDb';
import type { FleetEvent } from '@/music/fleet/protocol';
import { fleetEvtPattern, fleetEvtChannel } from '@/music/fleet/protocol';
import { resolveFleetResult } from '@/music/fleet/publish';
import { updateFleetSlot, markStaleSlotsIdle, getFleetState } from '@/music/fleet/state';
import { renderMasterPanel } from '@/music/fleet/masterPanel';
import { endLiveLyricsForWorker } from '@/music/lyrics/liveLyrics';
import { playerLabel } from '@/music/fleet/guildWorkers';
import { sendFleetBotGuildLog } from '@/utils/webhookLogger';

let subscriber: Redis | null = null;
const panelDebounce = new Map<string, ReturnType<typeof setTimeout>>();

function schedulePanelRefresh(client: any, guildId: string) {
  const existing = panelDebounce.get(guildId);
  if (existing) clearTimeout(existing);

  panelDebounce.set(
    guildId,
    setTimeout(() => {
      panelDebounce.delete(guildId);
      void (async () => {
        const settings = await getMusicSettings(guildId);
        if (!isFleetMusicPanel(settings)) return;
        await renderMasterPanel(client, guildId).catch((err: unknown) =>
          logger.error('[Fleet] panel refresh error:', err),
        );
      })();
    }, 500),
  );
}

async function handleFleetEvent(client: any, event: FleetEvent) {
  if (event.type === 'WORKER_STATE') {
    await updateFleetSlot(event.guildId, event.slot);

    const settings = await getMusicSettings(event.guildId);
    if (!isFleetMusicPanel(settings)) return;

    const isIdle = event.slot.status === 'idle' || !event.slot.trackTitle;
    if (isIdle) {
      await renderMasterPanel(client, event.guildId).catch((err: unknown) =>
        logger.error('[Fleet] panel idle refresh error:', err),
      );
      return;
    }

    schedulePanelRefresh(client, event.guildId);
    return;
  }

  if (event.type === 'COMMAND_RESULT') {
    resolveFleetResult(event);
    return;
  }

  if (event.type === 'WORKER_READY') {
    logger.info(`[Fleet] Worker ${event.workerId} ready (${event.botUserId})`);
    return;
  }

  if (event.type === 'FLEET_BOT_GUILD') {
    await sendFleetBotGuildLog(client, {
      action: event.action,
      workerLabel: playerLabel(event.workerId),
      botTag: event.botTag,
      botUserId: event.botUserId,
      guildId: event.guildId,
      guildName: event.guildName,
      memberCount: event.memberCount,
      inviterId: event.inviterId,
      inviterTag: event.inviterTag,
    }).catch((err: unknown) => logger.error('[Fleet] guild log send failed:', err));
  }
}

export async function startManagerFleetListener(client: any) {
  if (!isManagerBot() || !isFleetMode()) return;

  await connectRedis();
  const redis = getRedis();
  if (!redis) {
    logger.warn('[Fleet] Redis not available — fleet panel sync disabled');
    return;
  }

  subscriber = redis.duplicate();
  await subscriber.connect().catch(() => null);
  await subscriber.psubscribe(fleetEvtPattern());
  logger.info('[Fleet] Manager listening for fleet events');

  subscriber.on('pmessage', (_pattern, channel, raw) => {
    void (async () => {
      try {
        const event = JSON.parse(raw) as FleetEvent;

        if (event.type === 'WORKER_STATE' && event.slot.status === 'idle') {
          await endLiveLyricsForWorker(event.guildId, event.slot.workerId);
        }

        if (channel === fleetEvtChannel('global') && event.type === 'WORKER_READY') {
          await handleFleetEvent(client, event);
          return;
        }

        if (channel === fleetEvtChannel('global') && event.type === 'FLEET_BOT_GUILD') {
          await handleFleetEvent(client, event);
          return;
        }

        const guildId =
          event.type === 'WORKER_READY'
            ? 'global'
            : 'guildId' in event
              ? event.guildId
              : null;

        if (!guildId || guildId === 'global') {
          await handleFleetEvent(client, event);
          return;
        }

        await markStaleSlotsIdle(guildId);
        await handleFleetEvent(client, event);
      } catch (err: unknown) {
        logger.error('[Fleet] manager event error:', err);
      }
    })();
  });

  for (const guild of client.guilds.cache.values()) {
    await markStaleSlotsIdle(guild.id);
    const settings = await getMusicSettings(guild.id);
    if (isFleetMusicPanel(settings)) {
      await renderMasterPanel(client, guild.id).catch(() => null);
    }
  }

  setInterval(() => {
    for (const guild of client.guilds.cache.values()) {
      void markStaleSlotsIdle(guild.id).then(async (changed) => {
        if (!changed) return;
        const settings = await getMusicSettings(guild.id);
        if (isFleetMusicPanel(settings)) {
          schedulePanelRefresh(client, guild.id);
        }
      });
    }
  }, 30_000);

  setInterval(() => {
    for (const guild of client.guilds.cache.values()) {
      void (async () => {
        const settings = await getMusicSettings(guild.id);
        if (!isFleetMusicPanel(settings)) return;

        const state = await getFleetState(guild.id);
        const playing = state.slots.some(
          (slot) =>
            slot.trackTitle && (slot.status === 'playing' || slot.status === 'paused'),
        );
        if (!playing) return;

        await renderMasterPanel(client, guild.id).catch(() => null);
      })();
    }
  }, 3_000);
}

export async function stopManagerFleetListener() {
  for (const timer of panelDebounce.values()) clearTimeout(timer);
  panelDebounce.clear();

  if (subscriber) {
    await subscriber.quit().catch(() => subscriber?.disconnect());
    subscriber = null;
  }
}
