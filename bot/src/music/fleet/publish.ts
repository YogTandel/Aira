import { getRedis } from '@/lib/redis';
import type { FleetCommand, FleetEvent } from '@/music/fleet/protocol';
import { fleetCmdChannel, fleetEvtChannel } from '@/music/fleet/protocol';
import type { WorkerId } from '@/music/fleet/types';

export async function publishFleetCommand(workerId: WorkerId, command: FleetCommand) {
  const redis = getRedis();
  if (!redis) throw new Error('Redis is required for fleet mode');

  await redis.publish(fleetCmdChannel(workerId), JSON.stringify(command));
}

export async function publishFleetEvent(guildId: string, event: FleetEvent) {
  const redis = getRedis();
  if (!redis) return;

  await redis.publish(fleetEvtChannel(guildId), JSON.stringify(event));
}

export function createRequestId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const pendingResults = new Map<
  string,
  { resolve: (event: FleetEvent) => void; reject: (err: Error) => void; timer: ReturnType<typeof setTimeout> }
>();

export function waitForFleetResult(requestId: string, timeoutMs = 30_000): Promise<FleetEvent> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingResults.delete(requestId);
      reject(new Error('Fleet command timed out'));
    }, timeoutMs);

    pendingResults.set(requestId, { resolve, reject, timer });
  });
}

export function resolveFleetResult(event: FleetEvent) {
  if (event.type !== 'COMMAND_RESULT') return;
  const pending = pendingResults.get(event.requestId);
  if (!pending) return;

  clearTimeout(pending.timer);
  pendingResults.delete(event.requestId);
  pending.resolve(event);
}

export function rejectAllFleetResults(reason = 'Bot shutting down') {
  for (const [, pending] of pendingResults) {
    clearTimeout(pending.timer);
    pending.reject(new Error(reason));
  }
  pendingResults.clear();
}
