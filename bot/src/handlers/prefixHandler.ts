import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { sendCommandLog, sendErrorLog } from '@/utils/webhookLogger';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { noPrefixUsers, guildPrefixes } from '@/db/schema';

/**
 * Get the prefix for a specific guild.
 * Falls back to the env default if no per-guild prefix is set.
 */
async function getGuildPrefix(guildId: string): Promise<string> {
  try {
    const [row] = await db.select().from(guildPrefixes).where(eq(guildPrefixes.guildId, guildId));

    if (row?.prefix) return row.prefix;
  } catch {
    // DB error — fall through to default
  }
  return env.PREFIX;
}

export async function handlePrefix(message: any, commands: any, client: any) {
  try {
    if (!message || message.author?.bot) return;

    const content = message.content.trim();
    if (!content.length) return;

    const guildId = message.guild?.id;
    const prefix = guildId ? await getGuildPrefix(guildId) : env.PREFIX;

    let isNoPrefixUser = false;

    try {
      const [user] = await db
        .select()
        .from(noPrefixUsers)
        .where(eq(noPrefixUsers.id, message.author.id));

      if (user?.enabled) isNoPrefixUser = true;
    } catch {
      logger.error('NoPrefix DB error');
    }

    let name: string | undefined;
    let args: string[] = [];
    let usedPrefix = false;

    if (content.startsWith(prefix)) {
      usedPrefix = true;

      const sliced = content.slice(prefix.length).trim().split(/\s+/);
      name = sliced.shift()?.toLowerCase();
      args = sliced;
    } else if (isNoPrefixUser) {
      const split = content.split(/\s+/);
      name = split.shift()?.toLowerCase();
      args = split;
    } else {
      return;
    }

    if (!name) return;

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

    await command.executePrefix(message, args, name);

    const mode = usedPrefix ? 'PX' : 'NP';

    logger.info(`${mode}: ${name}`);

    await sendCommandLog({
      command: `${mode} ${name}`,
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
