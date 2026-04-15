import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { sendCommandLog, sendErrorLog } from '@/utils/webhookLogger';

export async function handlePrefix(message: any, commands: any, client: any) {
  try {
    if (!message || message.author?.bot) return;

    const prefix = env.PREFIX;
    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/\s+/);
    const name = args.shift()?.toLowerCase();

    if (!name) return;

    const command = commands.get(name);
    if (!command) return;

    await command.executePrefix(message, args);

    logger.info(`Prefix: ${name}`);

    await sendCommandLog({
      command: name,
      user: message.author,
      guild: message.guild ?? { name: 'DM', id: 'N/A' },
      channel: message.channel ?? { name: 'DM', id: 'N/A' },
      client,
    });
  } catch (err) {
    logger.error(`Prefix error`);
    sendErrorLog(err, 'Prefix Handler Error');
  }
}
