import type { Client } from 'discord.js';

import {
  DEFAULT_STATUS_ROTATE_MS,
  MIN_STATUS_ROTATE_MS,
  applyStoredPresence,
  ensureStatusMessages,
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

  await ensureStatusMessages();
  await applyStoredPresence(client).catch((err) => {
    logger.error('[Presence] Initial apply failed', err);
  });

  const tick = async () => {
    if (!boundClient?.user) return;
    try {
      const settings = await getPresenceSettings();
      if (!settings?.statusRotateEnabled) return;

      const messages = Array.isArray(settings.statusMessages)
        ? settings.statusMessages.filter((s) => s?.trim())
        : [];
      if (messages.length < 2) {
        // Still refresh dynamic fields for a single status
        await applyStoredPresence(boundClient);
        return;
      }

      await applyStoredPresence(boundClient, { advance: true });
    } catch (err) {
      logger.warn(`[Presence] Rotate tick failed: ${(err as Error).message}`);
    }
  };

  const settings = await getPresenceSettings();
  const ms = Math.max(
    MIN_STATUS_ROTATE_MS,
    settings?.statusRotateMs ?? DEFAULT_STATUS_ROTATE_MS,
  );

  rotateTimer = setInterval(() => void tick(), ms);
  logger.info(`[Presence] Status rotator started (every ${ms}ms)`);
}

/** Restart rotator after interval / enable changes. */
export async function restartStatusRotator(client: Client) {
  await startStatusRotator(client);
}
