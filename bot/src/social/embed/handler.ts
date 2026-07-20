import { MessageFlags, PermissionFlagsBits } from 'discord.js';

import { getEmbedSettingsCached } from '@/social/embed/cache';
import { socialEmbedConfig } from '@/social/embed/config';
import { findFixableLinks } from '@/social/embed/detectLinks';
import { renderBareFixerUrls, renderFixedLinkContent } from '@/social/embed/render';
import {
  prefetchFixerUrlsAwait,
  waitForMessageEmbed,
} from '@/social/embed/waitForEmbed';
import { logger } from '@/utils/logger';

async function deliverFixedEmbeds(
  message: any,
  links: ReturnType<typeof findFixableLinks>,
  settings: Awaited<ReturnType<typeof getEmbedSettingsCached>>,
  perms: any,
): Promise<void> {
  const fixedUrls = links.map((link) => link.fixedUrl);
  const bare = renderBareFixerUrls(links);
  const labeled = renderFixedLinkContent(links);
  const useBareFirst = links.some((link) => link.platform === 'instagram');
  const prefetchPromise = prefetchFixerUrlsAwait(fixedUrls);
  let reply: any;

  try {
    reply = await message.reply({
      content: useBareFirst ? bare : labeled,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error('[SocialEmbed] Failed reply:', err);
    if (!useBareFirst) {
      try {
        reply = await message.reply({ content: bare, allowedMentions: { parse: [] } });
      } catch (retryErr) {
        logger.error('[SocialEmbed] Failed bare reply:', retryErr);
        return;
      }
    } else {
      return;
    }
  }

  void prefetchPromise;
  let hasEmbed = await waitForMessageEmbed(message.client, reply);

  if (!hasEmbed && !useBareFirst && bare !== labeled) {
    try {
      await reply.edit({ content: bare, allowedMentions: { parse: [] } });
      hasEmbed = await waitForMessageEmbed(message.client, reply, 6_000);
    } catch {
      // keep labeled reply
    }
  }

  if (!hasEmbed) {
    logger.debug(`[SocialEmbed] No embed after wait for ${fixedUrls.join(', ')}`);
  }

  if (settings.suppressOriginal && perms.has(PermissionFlagsBits.ManageMessages)) {
    try {
      await message.edit({ flags: MessageFlags.SuppressEmbeds });
    } catch {
      // Original may already be suppressed or deleted
    }
  }
}

export async function handleSocialEmbedMessage(message: any): Promise<boolean> {
  if (!socialEmbedConfig.enabled) return false;
  if (!message.guild || message.author?.bot || !message.content?.trim()) return false;
  if (message.webhookId) return false;

  const links = findFixableLinks(message.content);
  if (!links.length) return false;

  const me = message.guild.members.me;
  if (!me) return false;

  const perms = message.channel.permissionsFor(me);
  if (
    !perms?.has(PermissionFlagsBits.SendMessages) ||
    !perms.has(PermissionFlagsBits.EmbedLinks)
  ) {
    return false;
  }

  const settings = await getEmbedSettingsCached(message.guild.id);
  if (settings.embedEnabled === false) return false;

  void deliverFixedEmbeds(message, links, settings, perms).catch((err) => {
    logger.error('[SocialEmbed] deliver failed:', err);
  });

  return true;
}
