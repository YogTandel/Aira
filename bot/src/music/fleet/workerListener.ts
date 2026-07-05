import Redis from 'ioredis';

import { getWorkerId, isWorkerBot } from '@/config/botRole';
import { env } from '@/config/env';
import { connectRedis, getRedis } from '@/lib/redis';
import { logger } from '@/utils/logger';
import type { FleetCommand } from '@/music/fleet/protocol';
import { fleetCmdChannel } from '@/music/fleet/protocol';
import {
  handleFleetControl,
  handleFleetDisconnect,
  handleFleetPlay,
  publishWorkerReady,
  syncFleetPlayerState,
} from '@/music/fleet/workerControl';
import { buildIdleFleetSlot } from '@/music/fleet/workerState';
import { publishFleetEvent } from '@/music/fleet/publish';
import { getPlayer } from '@/music/utils';

let subscriber: Redis | null = null;
let positionInterval: ReturnType<typeof setInterval> | null = null;

export async function startWorkerFleetListener(client: any) {
  if (!isWorkerBot()) return;

  const workerId = getWorkerId();
  if (!workerId) {
    logger.error('[Fleet] WORKER_ID is required when BOT_ROLE=worker');
    return;
  }

  await connectRedis();
  const redis = getRedis();
  if (!redis) {
    logger.error('[Fleet] Redis required for worker fleet listener');
    return;
  }

  subscriber = redis.duplicate();
  await subscriber.connect().catch(() => null);

  const channel = fleetCmdChannel(workerId);
  await subscriber.subscribe(channel);
  logger.info(`[Fleet] Worker ${workerId} listening on ${channel}`);

  subscriber.on('message', (_ch, raw) => {
    void (async () => {
      try {
        const command = JSON.parse(raw) as FleetCommand;
        if (command.type === 'PLAY') await handleFleetPlay(client, command);
        else if (command.type === 'CONTROL') await handleFleetControl(client, command);
        else if (command.type === 'DISCONNECT') await handleFleetDisconnect(client, command);
        else if (command.type === 'SYNC_STATE') await syncFleetPlayerState(client, command.guildId);
      } catch (err) {
        logger.error('[Fleet] worker command error:', err);
      }
    })();
  });

  await publishWorkerReady(client);

  for (const guild of client.guilds.cache.values()) {
    const player = getPlayer(client, guild.id);
    if (player?.connected) {
      await syncFleetPlayerState(client, guild.id);
    } else if (client.user?.id) {
      await publishFleetEvent(guild.id, {
        type: 'WORKER_STATE',
        guildId: guild.id,
        slot: buildIdleFleetSlot(workerId, client.user.id),
      });
    }
  }

  if (positionInterval) clearInterval(positionInterval);
  positionInterval = setInterval(() => {
    for (const guild of client.guilds.cache.values()) {
      const player = getPlayer(client, guild.id);
      if (player?.playing || player?.paused) {
        void syncFleetPlayerState(client, guild.id);
      }
    }
  }, 3000);
}

export async function stopWorkerFleetListener() {
  if (positionInterval) {
    clearInterval(positionInterval);
    positionInterval = null;
  }

  if (subscriber) {
    await subscriber.quit().catch(() => subscriber?.disconnect());
    subscriber = null;
  }
}

export function getWorkerBotIdForSlot(workerId: string) {
  const index = Number(workerId) - 1;
  return env.FLEET_WORKER_IDS[index] ?? '';
}
