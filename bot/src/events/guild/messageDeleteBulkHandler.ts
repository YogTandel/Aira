import { addSnipe, type SnipeData } from '@/utils/snipeCache';

/**
 * Handler for messageDeleteBulk event.
 * Caches each deleted message for the snipe command.
 *
 * NOTE: Only works for messages that were cached in memory.
 * After a bot restart, previously-sent messages won't be in cache,
 * and their delete events won't carry full data.
 */
export default async function messageDeleteBulkHandler(messages: any, channel: any) {
  try {
    if (!channel?.guild) return;

    // Iterate over the Collection of deleted messages
    const messageList = messages.values ? [...messages.values()] : [];

    for (const message of messageList) {
      try {
        // Only process cached messages with full author data
        if (!message.author) continue;
        if (message.author.bot) continue;

        const hasContent = message.content?.length > 0;
        const hasAttachments = message.attachments?.size > 0;
        const hasStickers = message.stickers?.size > 0;

        if (!hasContent && !hasAttachments && !hasStickers) continue;

        const data: SnipeData = {
          content: message.content || '',
          authorId: message.author.id,
          authorTag: message.author.tag,
          authorAvatar: message.author.displayAvatarURL({ size: 128 }),
          timestamp: Date.now(),
          channelId: channel.id,
          guildId: channel.guild.id,
          attachments: message.attachments.map((att: any) => ({
            url: att.url,
            name: att.name || 'file',
          })),
        };

        if (hasStickers) {
          const sticker = message.stickers.first();
          if (sticker) {
            const ext = sticker.format === 1 ? 'png' : 'webp';
            data.stickerUrl = `https://media.discordapp.net/stickers/${sticker.id}.${ext}`;
          }
        }

        addSnipe(data);
      } catch {
        // Individual message failures are non-fatal
      }
    }
  } catch {
    // Silently fail
  }
}
