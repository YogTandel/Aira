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
     * CHECK NO PREFIX USER
     */
    try {
      const [user] = await db
        .select()
        .from(noPrefixUsers)
        .where(eq(noPrefixUsers.id, message.author.id));

      if (user?.enabled) isNoPrefix = true;
    } catch {
      logger.error('NoPrefix DB error');
    }

    /**
     * PREFIX MODE
     */
    if (content.startsWith(prefix)) {
      const sliced = content.slice(prefix.length).trim().split(/\s+/);
      name = sliced.shift()?.toLowerCase();
      args = sliced;
    } else if (isNoPrefix) {
      /**
       * NO PREFIX MODE
       */
      const split = content.split(/\s+/);
      name = split.shift()?.toLowerCase();
      args = split;
    } else {
      return;
    }

    if (!name) return;

    /**
     * COMMAND RESOLUTION (MAIN + ALIASES)
     */
    let command = commands.get(name);

    if (!command) {
      for (const cmd of commands.values()) {
        if (cmd.aliases?.includes(name)) {
          command = cmd;
          break;
        }
      }
    }

    if (!command) return;

    /**
     * EXECUTE (pass command name for alias logic)
     */
    await command.executePrefix(message, args, name);

    logger.info(`${isNoPrefix ? 'NP' : 'PX'}: ${name}`);

    /**
     * LOG
     */
    await sendCommandLog({
      command: `${isNoPrefix ? 'NP' : 'PX'} ${name}`,
      user: message.author,
      guild: message.guild ?? { name: 'DM', id: 'N/A' },
      channel: message.channel ?? { name: 'DM', id: 'N/A' },
      client,
    });
  } catch (err) {
    logger.error('Prefix handler error:', err);
    await sendErrorLog(err, 'Prefix Handler Error', client);
  }
}
