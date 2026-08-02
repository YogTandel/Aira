import { db } from '@/db';
import { env } from '@/config/env';
import { isFleetMode, isManagerBot, isWorkerBot } from '@/config/botRole';
import { Client } from 'discord.js';
import { logger } from '@/utils/logger';
import { connectWS } from '@/services/ws';
import { showBanner } from '@/utils/banner';
import { guildPrefixes } from '@/db/schema';
import { sendStartupLog } from '@/utils/webhookLogger';
import { startStatusRotator } from '@/commands/customize/utils/statusRotator';
import { countDiscordAutomodRules } from '@/commands/automod/utils/automodRuleDefs';
import { ensureMusicRecovery } from '@/music/recovery';
import { cleanupStaleTempVoiceSessions } from '@/tempvoice/lifecycle';
import { connectRedis } from '@/lib/redis';
import { connectRiffyWhenReady } from '@/music/lavalinkReachability';
import { getLavalinkNodeSummary } from '@/config/lavalink';
import { startWorkerFleetListener } from '@/music/fleet/workerListener';
import { startManagerFleetListener } from '@/music/fleet/managerListener';
import { startSocialNotifyPoller } from '@/social/notify/poller';
import { startGithubNotifyPoller } from '@/github/poller';
import { initCounterManager } from '@/counter/manager';
import { initGiveawayManager } from '@/giveaway/manager';
import { initCurfewManager } from '@/security/curfew/manager';
import { initReminderManager } from '@/reminders/manager';

/**
 * Ensure every guild the bot is in has a row in the guild_prefixes table.
 * Runs once at startup so existing servers get the default prefix recorded.
 */
async function backfillGuildPrefixes(client: Client<true>) {
  try {
    const allGuildIds = client.guilds.cache.map((g) => g.id);
    if (!allGuildIds.length) return;

    // Get already‑registered guilds from the DB
    const existing = await db.select({ guildId: guildPrefixes.guildId }).from(guildPrefixes);
    const existingSet = new Set(existing.map((r) => r.guildId));

    const toInsert = allGuildIds
      .filter((id) => !existingSet.has(id))
      .map((guildId) => ({
        guildId,
        prefix: env.PREFIX,
        updatedAt: new Date().toISOString(),
      }));

    if (toInsert.length === 0) {
      logger.info('✅ All guilds already have a prefix row');
      return;
    }

    // Insert in batches to avoid overly large queries
    const BATCH = 25;
    for (let i = 0; i < toInsert.length; i += BATCH) {
      await db
        .insert(guildPrefixes)
        .values(toInsert.slice(i, i + BATCH))
        .onConflictDoNothing();
    }

    logger.info(`✅ Backfilled prefixes for ${toInsert.length} guild(s)`);
  } catch (err) {
    logger.error('Failed to backfill guild prefixes', err);
  }
}

export async function handleReady(client: Client<true>) {
  await showBanner();

  await connectRedis();

  logger.info(`🌐 Serving ${client.guilds.cache.size} servers`);
  logger.success(`🤖 Logged in as ${client.user.tag} (${env.BOT_ROLE}${env.WORKER_ID ? ` #${env.WORKER_ID}` : ''})`);

  if (isWorkerBot()) {
    logger.info(
      `🎵 Audio nodes configured: ${getLavalinkNodeSummary().join(', ')}`,
    );
    void connectRiffyWhenReady(client);
    ensureMusicRecovery(client);
    await startWorkerFleetListener(client);
    return;
  }

  logger.info(
    `🎵 Audio nodes configured: ${getLavalinkNodeSummary().join(', ')}`,
  );

  void connectRiffyWhenReady(client);

  ensureMusicRecovery(client);
  await startManagerFleetListener(client);
  void cleanupStaleTempVoiceSessions(client);

  // Backfill guild prefixes in the background (don't block startup)
  backfillGuildPrefixes(client).catch(() => {});

  countDiscordAutomodRules(client)
    .then((total) => {
      logger.info(`🛡️ Discord AutoMod rules across all servers: ${total}/100 (badge threshold)`);
    })
    .catch(() => {});

  connectWS(client);
  await startStatusRotator(client).catch((err) => {
    logger.error('[Presence] Failed to start status rotator', err);
  });
  // Discord sometimes drops the first presence packet — re-apply shortly after
  setTimeout(() => {
    void startStatusRotator(client).catch((err) => {
      logger.error('[Presence] Failed to re-start status rotator', err);
    });
  }, 5_000);
  startSocialNotifyPoller(client);
  startGithubNotifyPoller(client);
  initCounterManager(client);
  initGiveawayManager(client);
  initCurfewManager(client);
  initReminderManager(client);
  sendStartupLog(client);
}
