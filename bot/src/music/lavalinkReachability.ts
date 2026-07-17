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
          logger.info(`🎵 Audio node ready at ${node.host}:${node.port}`);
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
 * Wait until NodeLink (or another Lavalink-v4 node) accepts HTTP before Riffy init.
 * Docker healthchecks cover most of this; this is a safety net for local/dev.
 */
export async function connectRiffyWhenReady(client: any) {
  logger.info('🎵 Waiting for audio node to accept connections…');

  const ready = await waitForLavalinkReady(120_000);
  if (!ready) {
    logger.error('🎵 Audio node not reachable after 120s — will keep retrying in background');
    scheduleRiffyReconnect(client);
    return;
  }

  initRiffy(client);
  await sleep(2_000);

  if (getConnectedLavalinkNodes(client).length > 0) {
    logger.success('🎵 Connected to audio node');
    return;
  }

  logger.warn('🎵 Audio node HTTP is up but WebSocket not connected — retrying…');
  scheduleRiffyReconnect(client);
}

export function scheduleRiffyReconnect(client: any) {
  let attempts = 0;
  const maxAttempts = 20;

  const timer = setInterval(async () => {
    if (getConnectedLavalinkNodes(client).length > 0) {
      logger.success('🎵 Audio node connected (delayed)');
      clearInterval(timer);
      return;
    }

    attempts++;
    if (attempts > maxAttempts) {
      logger.error('🎵 Gave up connecting to NodeLink — check aira-nodelink logs');
      clearInterval(timer);
      return;
    }

    const ready = await waitForLavalinkReady(8_000);
    if (!ready) return;

    logger.info(`🎵 Audio node reconnect attempt ${attempts}/${maxAttempts}`);
    initRiffy(client);
  }, 15_000);
}
