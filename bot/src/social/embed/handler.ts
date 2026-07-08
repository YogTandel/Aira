import { MessageFlags, PermissionFlagsBits } from 'discord.js';

import { socialEmbedConfig } from '@/social/embed/config';
import { findFixableLinks } from '@/social/embed/detectLinks';
import { getEmbedSettings, isEmbedEnabledForGuild } from '@/social/embed/db';
import { renderFixedLinkContent } from '@/social/embed/render';
import { logger } from '@/utils/logger';

export async function handleSocialEmbedMessage(message: any): Promise<boolean> {
  if (!socialEmbedConfig.enabled) return false;
  if (!message.guild || message.author?.bot || !message.content?.trim()) return false;
  if (message.webhookId) return false;

  const me = message.guild.members.me;
  if (!me) return false;

  const perms = message.channel.permissionsFor(me);
  if (
    !perms?.has(PermissionFlagsBits.SendMessages) ||
    !perms.has(PermissionFlagsBits.EmbedLinks)
  ) {
    return false;
  }

  const links = findFixableLinks(message.content);
  if (!links.length) return false;

  if (!(await isEmbedEnabledForGuild(message.guild.id))) return false;

  const settings = await getEmbedSettings(message.guild.id);
  const content = renderFixedLinkContent(links);

  try {
    await message.reply({ content, allowedMentions: { parse: [] } });
  } catch (err) {
    logger.error('[SocialEmbed] Failed to send fixed link reply:', err);
    return false;
  }

  if (settings.suppressOriginal && perms.has(PermissionFlagsBits.ManageMessages)) {
    try {
      await message.edit({ flags: MessageFlags.SuppressEmbeds });
    } catch {
      // Original embed may already be suppressed or message deleted
    }
  }

  return true;
}
