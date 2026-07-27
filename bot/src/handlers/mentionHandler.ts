import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import { buildMentionUI } from '@/ui/buildMentionUI';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { safeReply } from '@/utils/safeReply';

export async function handleMention(message: any, client: any) {
  if (!message.guild) return;
  if (message.author.bot) return;

  const mentionRegex = new RegExp(`^<@!?${client.user.id}>$`);

  if (!mentionRegex.test(message.content.trim())) return;

  try {
    const prefix = await getGuildPrefix(message.guild.id);
    await safeReply(message, {
      components: [buildMentionUI(client, message, prefix)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: {
        repliedUser: true,
      },
    });
  } catch (err) {
    logger.error('Mention UI error:', err);
  }
}
