import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { sendCommandLog, sendErrorLog } from '@/utils/webhookLogger';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { buildPrefixErrorReply, buildPrefixMentionReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

import { getNoPrefixAccess } from '@/commands/np/db/npDb';

export async function handlePrefix(message: any, commands: any, client: any) {
  try {
    if (!message || message.author?.bot) return;

    const content = message.content.trim();
    if (!content.length) return;

    const guildId = message.guild?.id;
    const prefix = guildId ? await getGuildPrefix(guildId) : env.PREFIX;

    let isNoPrefixUser = false;

    try {
      isNoPrefixUser = await getNoPrefixAccess(message.author.id);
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

    if (typeof command.executePrefix !== 'function') {
      const slashName = command.data?.name ?? name;
      await message.reply(
        buildPrefixMentionReply(
          message.author,
          `${icons.info} \`/${slashName}\` is available as a slash command. Type \`/\` and pick **${slashName}**.`,
        ),
      );
      return;
    }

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
    const text =
      err instanceof Error && err.message
        ? err.message
        : 'Something went wrong while running that command.';

    logger.error('Prefix handler error:', err);

    try {
      if (message?.channel && message.author && !message.author.bot) {
        await message.reply(
          buildPrefixErrorReply(message.author, `${icons.cross} ${text}`),
        );
      }
    } catch (replyErr) {
      logger.error('Failed to send prefix error UI:', replyErr);
    }

    await sendErrorLog(err, 'Prefix Handler Error', client);
  }
}
