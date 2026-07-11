import type { Client } from 'discord.js';

import {
  DEFAULT_STATUS_ROTATE_MS,
  MIN_STATUS_ROTATE_MS,
  applyStoredPresence,
  ensurePresenceQueues,
  getPresenceSettings,
} from '@/commands/customize/utils/presenceSettings';
import { logger } from '@/utils/logger';

let rotateTimer: ReturnType<typeof setInterval> | null = null;
let boundClient: Client | null = null;

export function stopStatusRotator() {
  if (rotateTimer) {
    clearInterval(rotateTimer);
    rotateTimer = null;
  }
}

export async function startStatusRotator(client: Client) {
  boundClient = client;
  stopStatusRotator();

  await ensurePresenceQueues();
  await applyStoredPresence(client).catch((err) => {
    logger.error('[Presence] Initial apply failed', err);
  });

  const tick = async () => {
    if (!boundClient?.user) return;
    try {
      const settings = await getPresenceSettings();
      const mode = settings?.presenceMode === 'activity' ? 'activity' : 'custom';

      if (mode === 'custom') {
        if (!settings?.statusRotateEnabled) return;
        const messages = Array.isArray(settings.statusMessages)
          ? settings.statusMessages.filter((s) => s?.trim())
          : [];
        if (messages.length < 2) {
          await applyStoredPresence(boundClient, { mode: 'custom' });
          return;
        }
        await applyStoredPresence(boundClient, { advance: true, mode: 'custom' });
        return;
      }

      if (!settings?.activityRotateEnabled) return;
      const messages = Array.isArray(settings.activityMessages)
        ? settings.activityMessages.filter((s) => s?.trim())
        : [];
      if (messages.length < 2) {
        await applyStoredPresence(boundClient, { mode: 'activity' });
        return;
      }
      await applyStoredPresence(boundClient, { advance: true, mode: 'activity' });
    } catch (err) {
      logger.warn(`[Presence] Rotate tick failed: ${(err as Error).message}`);
    }
  };

  const settings = await getPresenceSettings();
  const mode = settings?.presenceMode === 'activity' ? 'activity' : 'custom';
  const ms = Math.max(
    MIN_STATUS_ROTATE_MS,
    mode === 'activity'
      ? (settings?.activityRotateMs ?? DEFAULT_STATUS_ROTATE_MS)
      : (settings?.statusRotateMs ?? DEFAULT_STATUS_ROTATE_MS),
  );

  rotateTimer = setInterval(() => void tick(), ms);
  logger.info(`[Presence] Rotator started mode=${mode} every ${ms}ms`);
}

export async function restartStatusRotator(client: Client) {
  await startStatusRotator(client);
}
