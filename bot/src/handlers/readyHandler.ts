import { Client } from 'discord.js';
import { connectWS } from '@/services/ws';
import { showBanner } from '@/utils/banner';
import { logger } from '@/utils/logger';
import { sendStartupLog } from '@/utils/webhookLogger';
import { applyStoredPresence } from '@/commands/customize/utils/presenceSettings';

export async function handleReady(client: Client<true>) {
  showBanner();

  logger.info(`🌐 Serving ${client.guilds.cache.size} servers`);
  logger.success(`🤖 Logged in as ${client.user.tag}`);

  connectWS(client);
  await applyStoredPresence(client).catch(() => {});
  sendStartupLog(client);
}
