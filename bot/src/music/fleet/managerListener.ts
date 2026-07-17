import Redis from 'ioredis';

import { isFleetMode, isManagerBot } from '@/config/botRole';
import { connectRedis, getRedis } from '@/lib/redis';
import { logger } from '@/utils/logger';
import { getMusicSettings, hasMusicPanel, isFleetMusicPanel } from '@/music/db/musicDb';
import type { FleetEvent } from '@/music/fleet/protocol';
import { fleetEvtPattern, fleetEvtChannel } from '@/music/fleet/protocol';
import { resolveFleetResult } from '@/music/fleet/publish';
import { updateFleetSlot, markStaleSlotsIdle, getFleetState } from '@/music/fleet/state';
import { syncFleetPanelFromSlot } from '@/music/fleet/syncFleetPlayingUi';
import { endFleetPlayReplyCard, syncFleetPlayReplyCard } from '@/music/fleet/fleetPlayReply';
import { resetFleetSlotPanelUi } from '@/music/fleet/fleetUiSync';
import { clearFleetCardCache } from '@/music/fleet/fleetCardCache';
import { publishManagerFleetState } from '@/music/fleet/managerFleetControl';
import { getPlayer } from '@/music/utils';
import { endLiveLyricsForWorker } from '@/music/lyrics/liveLyrics';
import { playerLabel } from '@/music/fleet/guildWorkers';
import { sendFleetBotGuildLog } from '@/utils/webhookLogger';
import { syncStandardPanelFromSlot } from '@/music/panel';

let subscriber: Redis | null = null;

async function handleFleetEvent(client: any, event: FleetEvent) {
  if (event.type === 'WORKER_STATE') {
    await updateFleetSlot(event.guildId, event.slot);

    const settings = await getMusicSettings(event.guildId);
    const isIdle = event.slot.status === 'idle' || !event.slot.trackTitle;

    // Standard /music setup: play stays on Main Aira. Don't let worker idle events gray the card
    // while the manager player is still active.
    if (hasMusicPanel(settings) && !isFleetMusicPanel(settings)) {
      if (isIdle) {
        const localPlayer = getPlayer(client, event.guildId);
        if (localPlayer?.current) return;
      }
      await syncStandardPanelFromSlot(client, event.guildId, event.slot).catch((err: unknown) =>
        logger.error('[Fleet] standard panel refresh error:', err),
      );
      return;
    }

    if (!isFleetMusicPanel(settings)) return;

    if (isIdle) {
      resetFleetSlotPanelUi(event.guildId, event.slot.workerId);
      clearFleetCardCache(event.guildId, event.slot.workerId);
      await endFleetPlayReplyCard(event.guildId, event.slot.workerId).catch(() => null);
    } else {
      void syncFleetPlayReplyCard(client, event.guildId, event.slot.workerId, {
        slot: event.slot,
      }).catch(() => null);
    }

    await syncFleetPanelFromSlot(client, event.guildId, event.slot, {
      forceImage: isIdle,
    }).catch((err: unknown) =>
      logger.error('[Fleet] panel refresh error:', err),
    );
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
      const state = await getFleetState(guild.id);
      const active = state.slots.find(
        (slot) => slot.trackTitle && (slot.status === 'playing' || slot.status === 'paused'),
      );
      if (active) {
        await syncFleetPanelFromSlot(client, guild.id, active).catch(() => null);
      }
    }
  }

  setInterval(() => {
    for (const guild of client.guilds.cache.values()) {
      void (async () => {
        const player = getPlayer(client, guild.id);
        if (player?.connected && player.current && (player.playing || player.paused)) {
          await publishManagerFleetState(client, guild.id).catch(() => null);
        }

        const changed = await markStaleSlotsIdle(guild.id);
        if (!changed) return;

        const settings = await getMusicSettings(guild.id);
        if (!isFleetMusicPanel(settings)) return;
        const state = await getFleetState(guild.id);
        for (const slot of state.slots) {
          if (slot.status !== 'idle') continue;
          resetFleetSlotPanelUi(guild.id, slot.workerId);
          clearFleetCardCache(guild.id, slot.workerId);
          await syncFleetPanelFromSlot(client, guild.id, slot, { forceImage: true }).catch(
            () => null,
          );
        }
      })();
    }
  }, 30_000);
}

export async function stopManagerFleetListener() {
  if (subscriber) {
    await subscriber.quit().catch(() => subscriber?.disconnect());
    subscriber = null;
  }
}
