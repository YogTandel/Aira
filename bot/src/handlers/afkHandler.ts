import { MessageFlags } from 'discord.js';

import { getAfk, removeAfk } from '@/utils/afkCache';
import { logger } from '@/utils/logger';
import {
  buildAfkReplyUI,
  buildAfkRemovedUI,
} from '@/commands/utility/afk/ui/AfkUI';

/**
 * Handle AFK logic on every message.
 *
 * 1. If the message author has an active AFK entry → remove it and notify them.
 * 2. If the message mentions any AFK users → reply with their AFK info.
 *
 * Ignores bot messages and DMs.
 */
export async function handleAfkMessage(message: any) {
  try {
    // Ignore bot messages and DMs
    if (message.author?.bot || !message.guild) return;

    const guildId = message.guild.id;
    const userId = message.author.id;

    // ── 1. Remove AFK if the author is AFK ──────────────────────────────
    const authorAfk = await getAfk(guildId, userId);
    if (authorAfk) {
      await removeAfk(guildId, userId);

      // Notify the user — try DM first, fall back to channel reply
      const removedUI = buildAfkRemovedUI(message.client, message.guild, message.author);

      try {
        await message.author.send({
          components: [removedUI],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch {
        // DMs may be disabled — reply in channel instead
        await message.reply({
          components: [removedUI],
          flags: MessageFlags.IsComponentsV2,
        });
      }
    }

    // ── 2. Check mentions for AFK users ─────────────────────────────────
    const mentions = message.mentions?.users;
    if (!mentions || mentions.size === 0) return;

    for (const [mentionedUserId, mentionedUser] of mentions) {
      // Skip bots and the message author
      if (mentionedUser.bot || mentionedUserId === userId) continue;

      const afkEntry = await getAfk(guildId, mentionedUserId);
      if (!afkEntry) continue;

      await message.reply({
        components: [buildAfkReplyUI(message.client, message.guild, afkEntry, mentionedUser)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  } catch (err) {
    logger.error('AFK handler error:', err);
  }
}
