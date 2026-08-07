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

let recoveryTimer: ReturnType<typeof setInterval> | null = null;

/** Recreate Riffy nodes removed after reconnect exhaustion (nodeMap entry deleted). */
function ensureConfiguredNodesExist(client: any) {
  const riffy = client.riffy;
  if (!riffy?.createNode) return;

  for (const config of lavalinkNodes) {
    const key = config.name;
    if (riffy.nodeMap?.has(key)) continue;

    logger.info(`🎵 Recreating audio node "${key}" (${config.host}:${config.port})`);
    try {
      riffy.createNode({
        name: config.name,
        host: config.host,
        port: config.port,
        password: config.password,
        secure: config.secure,
        regions: config.regions,
      });
    } catch (err) {
      logger.warn(
        `🎵 Failed to recreate node "${key}": ${(err as Error)?.message ?? err}`,
      );
    }
  }
}

/**
 * Keep trying until at least one audio node is connected.
 * Safe to call multiple times — only one recovery loop runs.
 *
 * Important: Riffy's `init()` is a no-op after the first call, and after
 * reconnect exhaustion it `destroy()`s the node out of `nodeMap`. Recovery
 * must call `createNode` again (not init).
 */
export function scheduleRiffyReconnect(client: any) {
  if (recoveryTimer) return;

  let attempts = 0;
  const maxAttempts = Number(process.env.LAVALINK_RECOVERY_ATTEMPTS) || 0; // 0 = forever

  recoveryTimer = setInterval(async () => {
    if (getConnectedLavalinkNodes(client).length > 0) {
      logger.success('🎵 Audio node connected (recovered)');
      if (recoveryTimer) clearInterval(recoveryTimer);
      recoveryTimer = null;
      return;
    }

    attempts++;
    if (maxAttempts > 0 && attempts > maxAttempts) {
      logger.error('🎵 Gave up recovering NodeLink — check aira-nodelink logs');
      if (recoveryTimer) clearInterval(recoveryTimer);
      recoveryTimer = null;
      return;
    }

    const ready = await waitForLavalinkReady(8_000);
    if (!ready) {
      if (attempts === 1 || attempts % 4 === 0) {
        logger.warn(
          `🎵 Waiting for NodeLink HTTP… (recovery ${attempts}${maxAttempts ? `/${maxAttempts}` : ''})`,
        );
      }
      return;
    }

    logger.info(
      `🎵 Audio node recovery attempt ${attempts}${maxAttempts ? `/${maxAttempts}` : ''}`,
    );

    if (!client.riffy?.initiated) {
      initRiffy(client);
    } else {
      ensureConfiguredNodesExist(client);
    }
  }, 15_000);
}
