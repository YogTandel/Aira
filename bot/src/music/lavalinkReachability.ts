import { lavalinkNodes } from '@/config/lavalink';
import { getConnectedLavalinkNodes, initRiffy } from '@/music/riffyClient';
import { logger } from '@/utils/logger';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pingLavalinkNode(node: (typeof lavalinkNodes)[number]) {
  const protocol = node.secure ? 'https' : 'http';
  const url = `${protocol}://${node.host}:${node.port}/version`;

  const response = await fetch(url, {
    headers: { Authorization: node.password },
    signal: AbortSignal.timeout(4_000),
  });

  return response.ok;
}

export async function waitForLavalinkReady(timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    for (const node of lavalinkNodes) {
      try {
        if (await pingLavalinkNode(node)) {
          logger.info(`🎵 Lavalink ready at ${node.host}:${node.port}`);
          return true;
        }
      } catch {
        // not ready yet
      }
    }

    await sleep(2_000);
  }

  return false;
}

/**
 * Lavalink takes 30–90s to boot (JVM + plugins). Docker only waits for container start,
 * so Riffy must not init until the HTTP port responds.
 */
export async function connectRiffyWhenReady(client: any) {
  logger.info('🎵 Waiting for Lavalink to accept connections…');

  const ready = await waitForLavalinkReady(120_000);
  if (!ready) {
    logger.error('🎵 Lavalink not reachable after 120s — will keep retrying in background');
    scheduleRiffyReconnect(client);
    return;
  }

  initRiffy(client);
  await sleep(2_000);

  if (getConnectedLavalinkNodes(client).length > 0) {
    logger.success('🎵 Connected to Lavalink');
    return;
  }

  logger.warn('🎵 Lavalink is up but WebSocket not connected — retrying…');
  scheduleRiffyReconnect(client);
}

export function scheduleRiffyReconnect(client: any) {
  let attempts = 0;
  const maxAttempts = 20;

  const timer = setInterval(async () => {
    if (getConnectedLavalinkNodes(client).length > 0) {
      logger.success('🎵 Lavalink connected (delayed)');
      clearInterval(timer);
      return;
    }

    attempts++;
    if (attempts > maxAttempts) {
      logger.error('🎵 Gave up connecting to Lavalink — check aira-lavalink logs in Dozzle');
      clearInterval(timer);
      return;
    }

    const ready = await waitForLavalinkReady(8_000);
    if (!ready) return;

    logger.info(`🎵 Lavalink reconnect attempt ${attempts}/${maxAttempts}`);
    initRiffy(client);
  }, 15_000);
}
