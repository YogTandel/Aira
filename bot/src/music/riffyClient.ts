import { ensureNativePlaybackRate, syncPlayerAudioState } from '@/music/playerControls';
import { logger } from '@/utils/logger';
import { sendLavalinkStatusLog } from '@/utils/webhookLogger';
import { Riffy } from 'riffy';
import { LAVALINK_DEFAULT_SEARCH, lavalinkNodes } from '@/config/lavalink';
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
    `🎵 Search: ${LAVALINK_DEFAULT_SEARCH} (/play + prefix + autocomplete: Spotify first, SC stream rematch)`,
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
    // Spotify catalog for text/autocomplete; resolve.ts rematches SC/YT for Spotify URLs.
    defaultSearchPlatform: 'spsearch',
    restVersion: 'v4',
    autoResume: false,
    resumeTimeout: 0,
    autoMigratePlayers: true,
    migrateOnDisconnect: true,
    migrateOnFailure: true,
    bypassChecks: {
      nodeFetchInfo: false,
    },
    plugins: [],
  } as any);

  client.riffy = riffy;

  const lavalinkLogContext = (node: any) => ({
    client,
    node: {
      name: node.name,
      host: node.host,
      port: node.port,
      secure: node.secure,
    },
    connectedCount: () => getConnectedLavalinkNodes(client).length,
    totalCount: nodes.length,
  });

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

  riffy.on('nodeError', (node: any, error: Error) => {
    logger.error(`🎵 Audio node "${node.name}" error: ${error.message}`);
    const ctx = lavalinkLogContext(node);
    sendLavalinkStatusLog({
      event: 'error',
      ...ctx,
      error: error.message,
      connectedCount: ctx.connectedCount(),
    }).catch(() => {});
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
