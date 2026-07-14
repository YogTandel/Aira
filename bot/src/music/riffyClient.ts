import { LAVALINK_DEFAULT_SEARCH, lavalinkNodes } from '@/config/lavalink';
import { syncPlayerAudioState } from '@/music/playerControls';
import { getSpotifyCredentials } from '@/music/spotifyApi';
import { logger } from '@/utils/logger';
import { sendLavalinkStatusLog } from '@/utils/webhookLogger';
import { createRequire } from 'node:module';
import { Riffy } from 'riffy';

const require = createRequire(import.meta.url);
const { Spotify } = require('riffy-spotify') as {
  Spotify: new (options: { clientId: string; clientSecret: string }) => any;
};

export function setupRiffy(client: any) {
  const nodes = lavalinkNodes.map((node) => ({
    name: node.name,
    host: node.host,
    port: node.port,
    password: node.password,
    secure: node.secure,
    regions: node.regions,
  }));

  logger.info(`🎵 Configuring ${nodes.length} Lavalink node(s): ${nodes.map((n) => n.name).join(', ')}`);
  logger.info(
    `🎵 Search: ${LAVALINK_DEFAULT_SEARCH} (/play + prefix + autocomplete: Spotify first, SC stream rematch)`,
  );

  if (!process.env.YOUTUBE_OAUTH_REFRESH_TOKEN?.trim()) {
    logger.warn(
      '🎵 YOUTUBE_OAUTH_REFRESH_TOKEN is not set — YouTube playback will fail for most tracks. Run: bun run youtube:oauth',
    );
  }

  // Aria-Melody pattern: resolve Spotify URLs on the bot via riffy-spotify (not LavaSrc over WARP).
  const plugins: any[] = [];
  let spotifyPlugin: any = null;
  const spotifyCreds = getSpotifyCredentials();
  if (spotifyCreds) {
    spotifyPlugin = new Spotify({
      clientId: spotifyCreds.clientId,
      clientSecret: spotifyCreds.clientSecret,
    });
    plugins.push(spotifyPlugin);
    logger.info('🎵 riffy-spotify plugin enabled (bot-side Spotify → stream rematch)');
  } else {
    logger.warn(
      '🎵 riffy-spotify disabled — set SPOTIFY_CLIENT_ID + SPOTIFY_CLIENT_SECRET (same as Aria-Melody)',
    );
  }

  const riffy = new Riffy(client, nodes, {
    send: (payload: any) => {
      const guild = client.guilds.cache.get(payload.d.guild_id);
      if (guild) guild.shard.send(payload);
    },
    // Spotify catalog for search; resolve.ts rematches SoundCloud for playback when needed.
    // Unresolved riffy-spotify tracks also search this platform on play() — prefer rematch in resolve.ts.
    defaultSearchPlatform: 'scsearch',
    restVersion: 'v4',
    autoResume: false,
    resumeTimeout: 0,
    autoMigratePlayers: true,
    migrateOnDisconnect: true,
    migrateOnFailure: true,
    bypassChecks: {
      nodeFetchInfo: false,
    },
    plugins,
  } as any);

  // Stock riffy-spotify drops `source` when forwarding non-Spotify queries — breaks SC/YT rematch.
  if (spotifyPlugin?._resolve) {
    const pluginHandle = spotifyPlugin.resolve.bind(spotifyPlugin);
    const coreResolve = spotifyPlugin._resolve.bind(spotifyPlugin);
    spotifyPlugin.resolve = async (opts: any) => {
      const raw = opts?.query?.query ?? opts?.query ?? '';
      const q = String(raw);
      if (/(?:open\.spotify\.com\/|spotify:)/i.test(q)) {
        return pluginHandle(opts);
      }
      return coreResolve(opts);
    };
  }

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
    logger.info(`🎵 Lavalink node "${node.name}" connected (${node.host}:${node.port})`);
    const ctx = lavalinkLogContext(node);
    sendLavalinkStatusLog({
      event: 'connect',
      ...ctx,
      connectedCount: ctx.connectedCount(),
    }).catch(() => {});
  });

  riffy.on('nodeReconnect', (node: any) => {
    logger.info(`🎵 Lavalink node "${node.name}" reconnected`);
    const ctx = lavalinkLogContext(node);
    sendLavalinkStatusLog({
      event: 'reconnect',
      ...ctx,
      connectedCount: ctx.connectedCount(),
    }).catch(() => {});
  });

  riffy.on('nodeDisconnect', (node: any, reason: string) => {
    logger.warn(`🎵 Lavalink node "${node.name}" disconnected: ${reason}`);
    const ctx = lavalinkLogContext(node);
    sendLavalinkStatusLog({
      event: 'disconnect',
      ...ctx,
      reason,
      connectedCount: ctx.connectedCount(),
    }).catch(() => {});
  });

  riffy.on('nodeError', (node: any, error: Error) => {
    logger.error(`🎵 Lavalink node "${node.name}" error: ${error.message}`);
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
    // New node has a clean filter graph — force re-apply so speed/pitch cannot drift.
    player._syncedFilter = undefined;
    void syncPlayerAudioState(player, { force: true }).catch((err) => {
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
