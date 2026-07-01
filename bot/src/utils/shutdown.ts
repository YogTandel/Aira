import { Client } from 'discord.js';
import { Sentry } from '@/lib/sentry';
import { logger, logtail } from '@/utils/logger';
import { sendErrorLog, sendShutdownLog } from '@/utils/webhookLogger';
import { shutdownAllMusicSessions } from '@/music/recovery';
import { disconnectRedis } from '@/lib/redis';

export function createShutdownHandler(client: Client) {
  let isShuttingDown = false;

  return async function shutdown(signal: string) {
    if (isShuttingDown) return;
    isShuttingDown = true;

    try {
      logger.warn(`[SHUTDOWN] (${signal})`);

      await shutdownAllMusicSessions(client);

      await disconnectRedis();

      await sendShutdownLog(client, signal);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await client.destroy();

      await logtail?.flush();

      logger.info('✅ Discord client destroyed');
      process.exit(0);
    } catch (err) {
      logger.error('Shutdown error');
      Sentry.captureException(err);
      await sendErrorLog(err, 'Shutdown Error');

      await logtail?.flush();

      await new Promise((resolve) => setTimeout(resolve, 1000));
      process.exit(1);
    }
  };
}
