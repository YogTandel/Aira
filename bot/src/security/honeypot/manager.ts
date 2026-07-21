import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import type { Message } from 'discord.js';

import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { HONEYPOT_ACCENT, actionLabel } from './constants';
import { upsertHoneypotSettings, type HoneypotSettings } from './settings';

async function dmWarning(message: Message) {
  try {
    await message.author.send(
      `${icons.warn} You posted in a honeypot trap channel in **${message.guild?.name}** and triggered its automated protection.`,
    );
  } catch {
    // DMs closed — ignore
  }
}

async function cleanupRecentMessages(message: Message) {
  try {
    const channel = message.channel;
    if (!channel.isTextBased() || !('messages' in channel)) return;
    const recent = await channel.messages.fetch({ limit: 50 });
    const authored = recent.filter((m) => m.author.id === message.author.id);
    if (authored.size === 0) return;
    if (authored.size === 1) {
      await authored.first()?.delete().catch(() => {});
    } else {
      await (channel as any).bulkDelete(authored, true).catch(() => {});
    }
  } catch (err) {
    logger.debug(`[Honeypot] cleanup failed: ${(err as Error).message}`);
  }
}

async function applyPunishment(message: Message, action: HoneypotSettings['action']) {
  const member = message.member;
  if (!member || action === 'none') return { applied: false, reason: null as string | null };

  try {
    if (action === 'ban' && member.bannable) {
      await member.ban({ reason: 'Honeypot triggered', deleteMessageSeconds: 3600 });
      return { applied: true, reason: null };
    }
    if (action === 'kick' && member.kickable) {
      await member.kick('Honeypot triggered');
      return { applied: true, reason: null };
    }
    return { applied: false, reason: 'Missing permissions / role hierarchy to act on this member.' };
  } catch (err) {
    return { applied: false, reason: (err as Error).message };
  }
}

async function sendTriggerLog(message: Message, settings: HoneypotSettings, applied: boolean, reason: string | null) {
  if (!settings.logChannelId) return;

  try {
    const channel =
      message.guild?.channels.cache.get(settings.logChannelId) ??
      (await message.guild?.channels.fetch(settings.logChannelId).catch(() => null));

    if (!channel?.isTextBased?.()) return;

    const timestamp = Math.floor(Date.now() / 1000);
    const container = new ContainerBuilder()
      .setAccentColor(HONEYPOT_ACCENT)
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## ${icons.warn} Honeypot Triggered`),
            new TextDisplayBuilder().setContent(
              [
                `**Member:** ${message.author.tag} (<@${message.author.id}>)`,
                `**Channel:** <#${message.channelId}>`,
                `**Action:** ${actionLabel(settings.action)}${applied ? '' : ' — **not applied**'}`,
                reason ? `**Reason:** ${reason}` : null,
              ]
                .filter(Boolean)
                .join('\n'),
            ),
          )
          .setThumbnailAccessory(
            new ThumbnailBuilder().setURL(message.author.displayAvatarURL({ size: 256 })),
          ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F>`));

    await (channel as any).send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.debug(`[Honeypot] log send failed: ${(err as Error).message}`);
  }
}

export async function triggerHoneypot(message: Message, settings: HoneypotSettings) {
  await dmWarning(message);
  await cleanupRecentMessages(message);
  const { applied, reason } = await applyPunishment(message, settings.action);

  await upsertHoneypotSettings(message.guild!.id, { lastTriggeredAt: Date.now() });
  await sendTriggerLog(message, settings, applied, reason);
}
