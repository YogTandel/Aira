import { env } from '@/config/env';
import type { WorkerId } from '@/music/fleet/types';

export function isManagerBot() {
  return env.BOT_ROLE === 'manager';
}

export function isWorkerBot() {
  return env.BOT_ROLE === 'worker';
}

export function isFleetMode() {
  return isManagerBot() && env.FLEET_WORKER_IDS.length > 0;
}

export function getWorkerId(): WorkerId | null {
  if (!isWorkerBot() || !env.WORKER_ID) return null;
  return env.WORKER_ID;
}
