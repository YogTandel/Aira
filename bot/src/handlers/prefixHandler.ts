import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { sendCommandLog, sendErrorLog } from '@/utils/webhookLogger';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { noPrefixUsers } from '@/db/schema';

export async function handlePrefix(message: any, commands: any, client: any) {
  try {
    if (!message || message.author?.bot) return;

    const content = message.content.trim();
    const prefix = env.PREFIX;

    let isNoPrefix = false;
    let name: string | undefined;
    let args: string[] = [];

    /**
     * 🔥 CHECK NO PREFIX USER
     */
    try {
      const [user] = await db
        .select()
        .from(noPrefixUsers)
        .where(eq(noPrefixUsers.id, message.author.id));

      if (user?.enabled) {
        isNoPrefix = true;
      }
    } catch (err) {
      logger.error('NoPrefix DB error');
    }

    /**
     * 🔵 PREFIX MODE
     */
    if (content.startsWith(prefix)) {
      const sliced = content.slice(prefix.length).trim().split(/\s+/);
      name = sliced.shift()?.toLowerCase();
      args = sliced;
    } else if (isNoPrefix) {
      /**
       * 🟢 NO PREFIX MODE
       */
      const split = content.split(/\s+/);
      name = split.shift()?.toLowerCase();
      args = split;
    } else {
      return; // ❌ ignore
    }

    if (!name) return;

    const command = commands.get(name);
    if (!command) return;

    /**
     * 🔥 EXECUTE
     */
    await command.executePrefix(message, args);

    logger.info(`${isNoPrefix ? 'NP' : 'PX'}: ${name}`);

    /**
     * 🔥 LOG (same system)
     */
    await sendCommandLog({
      command: `${isNoPrefix ? 'NP' : 'PX'} ${name}`,
      user: message.author,
      guild: message.guild ?? { name: 'DM', id: 'N/A' },
      channel: message.channel ?? { name: 'DM', id: 'N/A' },
      client,
    });
  } catch (err) {
    logger.error(`Prefix error`);
    await sendErrorLog(err, 'Prefix Handler Error', client);
  }
}
