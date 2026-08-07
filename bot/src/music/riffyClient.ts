import { ensureNativePlaybackRate, syncPlayerAudioState } from '@/music/playerControls';
import { logger } from '@/utils/logger';
import { sendLavalinkStatusLog } from '@/utils/webhookLogger';
import { Riffy } from 'riffy';
import { LAVALINK_DEFAULT_SEARCH, lavalinkNodes } from '@/config/lavalink';

/** Riffy defaults to 3 tries then destroy() — NodeLink 1006 drops left music dead until restart. */
const NODE_RECONNECT_TRIES = Number(process.env.LAVALINK_RECONNECT_TRIES) || 10_000;
const NODE_RECONNECT_TIMEOUT_MS = Number(process.env.LAVALINK_RECONNECT_TIMEOUT_MS) || 8_000;

function requestAudioNodeRecovery(client: any) {
  // Lazy import avoids circular dep with lavalinkReachability ↔ riffyClient.
  void import('@/music/lavalinkReachability').then(({ scheduleRiffyReconnect }) => {
    scheduleRiffyReconnect(client);
  });
}

export function setupRiffy(client: any) {
  const nodes = lavalinkNodes.map((node) => ({
    name: node.name,
    host: node.host,
    port: node.port,
    password: node.password,
    secure: node.secure,
    regions: node.regions,
  }));

  logger.info(`🎵 Configuring ${nodes.length} audio node(s) (NodeLink/Lavalink v4): ${nodes.map((n) => n.name).join(', ')}`);
  logger.info(
    `🎵 Search: ${LAVALINK_DEFAULT_SEARCH} (Spotify / YouTube Music first; SoundCloud last)`,
  );

  if (!process.env.YOUTUBE_OAUTH_REFRESH_TOKEN?.trim()) {
    logger.warn(
      '🎵 YOUTUBE_OAUTH_REFRESH_TOKEN is not set — YouTube playback may fail for many tracks. Run: bun run youtube:oauth',
    );
  }

  const riffy = new Riffy(client, nodes, {
    send: (payload: any) => {
      const guild = client.guilds.cache.get(payload.d.guild_id);
      if (guild) guild.shard.send(payload);
    },
    // NodeLink Spotify mirrors to YouTube; resolve.ts prefers YTM over SoundCloud.
    defaultSearchPlatform: 'spsearch',
    restVersion: 'v4',
    autoResume: false,
    resumeTimeout: 0,
    autoMigratePlayers: true,
    migrateOnDisconnect: true,
    migrateOnFailure: true,
    reconnectTries: NODE_RECONNECT_TRIES,
    reconnectTimeout: NODE_RECONNECT_TIMEOUT_MS,
    bypassChecks: {
      nodeFetchInfo: false,
    },
    plugins: [],
  } as any);

  client.riffy = riffy;

  /** Riffy may pass a Node or a Player (unknown NodeLink WS events). */
  const resolveAudioNode = (target: any) => {
    if (target?.host != null || target?.name != null) return target;
    return target?.node ?? null;
  };

  const lavalinkLogContext = (target: any) => {
    const node = resolveAudioNode(target);
    return {
      client,
      node: {
        name: node?.name ?? 'unknown',
        host: node?.host,
        port: node?.port,
        secure: node?.secure,
      },
      connectedCount: () => getConnectedLavalinkNodes(client).length,
      totalCount: nodes.length,
    };
  };

  riffy.on('nodeConnect', (node: any) => {
    logger.info(`🎵 Audio node "${node.name}" connected (${node.host}:${node.port})`);
    const ctx = lavalinkLogContext(node);
    sendLavalinkStatusLog({
      event: 'connect',
      ...ctx,
      connectedCount: ctx.connectedCount(),
    }).catch(() => {});
  });

  riffy.on('nodeReconnect', (node: any) => {
    logger.info(`🎵 Audio node "${node.name}" reconnected`);
    const ctx = lavalinkLogContext(node);
    sendLavalinkStatusLog({
      event: 'reconnect',
      ...ctx,
      connectedCount: ctx.connectedCount(),
    }).catch(() => {});
  });

  riffy.on('nodeDisconnect', (node: any, payload: { code?: number; reason?: string } | string) => {
    const reason =
      typeof payload === 'string'
        ? payload
        : [payload?.code != null ? `code=${payload.code}` : null, payload?.reason]
            .filter(Boolean)
            .join(' ') || 'unknown';
    logger.warn(`🎵 Audio node "${node.name}" disconnected: ${reason}`);
    const ctx = lavalinkLogContext(node);
    sendLavalinkStatusLog({
      event: 'disconnect',
      ...ctx,
      reason,
      connectedCount: ctx.connectedCount(),
    }).catch(() => {});
  });

  // NodeLink sends extra WS events (PlayerCreated/Connected, FiltersChanged, …).
  // Riffy still emits nodeError for those even after forwarding them as NodeLink events.
  const isBenignNodeLinkUnknownEvent = (message: string) =>
    /Node encountered an unknown event: '/.test(message);

  riffy.on('nodeError', (target: any, error: Error) => {
    const message = error?.message ?? String(error);
    if (isBenignNodeLinkUnknownEvent(message)) {
      logger.debug(`🎵 Ignoring NodeLink WS event noise: ${message}`);
      return;
    }
    const node = resolveAudioNode(target);
    const name = node?.name ?? 'unknown';
    logger.error(`🎵 Audio node "${name}" error: ${message}`);
    const ctx = lavalinkLogContext(target);
    sendLavalinkStatusLog({
      event: 'error',
      ...ctx,
      error: message,
      connectedCount: ctx.connectedCount(),
    }).catch(() => {});

    // Riffy destroys the node after reconnectTries — recreate when NodeLink is back.
    if (/Unable to connect with .+ after \d+ attempts/i.test(message)) {
      requestAudioNodeRecovery(client);
    }
  });

  riffy.on('nodeDestroy', (node: any) => {
    logger.warn(`🎵 Audio node "${node?.name ?? 'unknown'}" destroyed — scheduling recovery`);
    requestAudioNodeRecovery(client);
  });

  riffy.on('playerMigrated', (player: any, oldNode: any, newNode: any) => {
    logger.warn(
      `🎵 Player migrated in guild ${player.guildId}: ${oldNode.name} → ${newNode.name}`,
    );
    player._syncedFilter = undefined;
    void syncPlayerAudioState(player, { force: true })
      .then(() => ensureNativePlaybackRate(player, { force: true }))
      .catch((err) => {
      logger.error(`🎵 Failed to re-sync filters after migration in ${player.guildId}:`, err);
    });
  });

  riffy.on('playerMigrationFailed', (player: any, error: Error) => {
    logger.error(`🎵 Player migration failed in guild ${player.guildId}: ${error.message}`);
  });

  return riffy;
}

export function initRiffy(client: any) {
  if (!client.riffy) return;
  client.riffy.init(client.user.id);
}

export function getConnectedLavalinkNodes(client: any) {
  const riffy = client.riffy;
  if (!riffy?.nodeMap) return [];

  return [...riffy.nodeMap.values()].filter((node: any) => node.connected);
}
