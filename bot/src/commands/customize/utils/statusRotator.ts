import type { Client } from 'discord.js';

import {
  DEFAULT_STATUS_ROTATE_MS,
  MIN_STATUS_ROTATE_MS,
  applyStoredPresence,
  ensurePresenceQueues,
  getPresenceSettings,
} from '@/commands/customize/utils/presenceSettings';
import { logger } from '@/utils/logger';

let customTimer: ReturnType<typeof setInterval> | null = null;
let activityTimer: ReturnType<typeof setInterval> | null = null;
let boundClient: Client | null = null;

export function stopStatusRotator() {
  if (customTimer) {
    clearInterval(customTimer);
    customTimer = null;
  }
  if (activityTimer) {
    clearInterval(activityTimer);
    activityTimer = null;
  }
}

export async function startStatusRotator(client: Client) {
  boundClient = client;
  stopStatusRotator();

  await ensurePresenceQueues();
  await applyStoredPresence(client).catch((err) => {
    logger.error('[Presence] Initial apply failed', err);
  });

  const settings = await getPresenceSettings();
  const customMs = Math.max(
    MIN_STATUS_ROTATE_MS,
    settings?.statusRotateMs ?? DEFAULT_STATUS_ROTATE_MS,
  );
  const activityMs = Math.max(
    MIN_STATUS_ROTATE_MS,
    settings?.activityRotateMs ?? DEFAULT_STATUS_ROTATE_MS,
  );

  customTimer = setInterval(() => {
    void (async () => {
      if (!boundClient?.user) return;
      try {
        const s = await getPresenceSettings();
        if (!s?.statusRotateEnabled) return;
        const messages = Array.isArray(s.statusMessages)
          ? s.statusMessages.filter((x) => x?.trim())
          : [];
        if (messages.length < 2) {
          await applyStoredPresence(boundClient);
          return;
        }
        await applyStoredPresence(boundClient, { advanceCustom: true });
      } catch (err) {
        logger.warn(`[Presence] Custom rotate failed: ${(err as Error).message}`);
      }
    })();
  }, customMs);

  activityTimer = setInterval(() => {
    void (async () => {
      if (!boundClient?.user) return;
      try {
        const s = await getPresenceSettings();
        if (!s?.activityRotateEnabled) return;
        const messages = Array.isArray(s.activityMessages)
          ? s.activityMessages.filter((x) => x?.trim())
          : [];
        if (messages.length < 2) {
          await applyStoredPresence(boundClient);
          return;
        }
        await applyStoredPresence(boundClient, { advanceActivity: true });
      } catch (err) {
        logger.warn(`[Presence] Activity rotate failed: ${(err as Error).message}`);
      }
    })();
  }, activityMs);

  logger.info(
    `[Presence] Dual rotator started custom=${customMs}ms activity=${activityMs}ms`,
  );
}

export async function restartStatusRotator(client: Client) {
  await startStatusRotator(client);
}
