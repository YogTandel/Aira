import { Client } from 'discord.js';
import { Sentry } from '@/lib/sentry';
import { logger } from '@/utils/logger';
import { sendErrorLog, sendShutdownLog } from '@/utils/webhookLogger';

export function createShutdownHandler(client: Client) {
  let isShuttingDown = false;

  return async function shutdown(signal: string) {
    if (isShuttingDown) return;
    isShuttingDown = true;

    try {
      logger.warn(`[SHUTDOWN] (${signal})`);

      await sendShutdownLog(client, signal);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await client.destroy();

      logger.info('✅ Discord client destroyed');
      process.exit(0);
    } catch (err) {
      logger.error('Shutdown error');
      Sentry.captureException(err);
      await sendErrorLog(err, 'Shutdown Error');

      await new Promise((resolve) => setTimeout(resolve, 1000));
      process.exit(1);
    }
  };
}
