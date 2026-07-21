import type { Message, TextChannel } from 'discord.js';
import { ChannelType, EmbedBuilder } from 'discord.js';

import {
  createSuggestion,
  generateSuggestionCode,
  getSuggestionSettings,
} from '@/suggestions/db';
import { logger } from '@/utils/logger';

function wordCount(content: string): number {
  return content.trim().split(/\s+/).filter(Boolean).length;
}

export async function handleSuggestionMessage(message: Message): Promise<boolean> {
  if (!message.guild || message.author.bot || !message.content) return false;

  try {
    const settings = await getSuggestionSettings(message.guild.id);
    if (!settings?.enabled || !settings.channelId) return false;
    if (message.channel.id !== settings.channelId) return false;
    if (wordCount(message.content) < 5) return false;

    const code = generateSuggestionCode();
    const content = message.content;

    const channel = message.channel as TextChannel;
    if (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) {
      return false;
    }

    await message.delete().catch(() => null);

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
      .setDescription(content)
      .setFooter({ text: `Suggestion #${code}` })
      .setTimestamp();

    const sent = await channel.send({
      content: `<@${message.author.id}>`,
      embeds: [embed],
    });

    const thread = await sent.startThread({
      name: `suggestion-${code}`,
      autoArchiveDuration: 1440,
      reason: 'Suggestion discussion',
    }).catch(() => null);

    await sent.react('👍').catch(() => null);
    await sent.react('👎').catch(() => null);

    await createSuggestion({
      id: code,
      guildId: message.guild.id,
      authorId: message.author.id,
      messageId: sent.id,
      threadId: thread?.id ?? null,
    });

    return true;
  } catch (err) {
    logger.error('[Suggestions] message intake failed:', err);
    return false;
  }
}
