import type { Message } from 'discord.js';
import { db } from '@/db';
import { scamShieldHits } from '@/db/schema';
import { logger } from '@/utils/logger';
import { buildFlagNotice } from './flagNotice';
import { storeOcrAutoHash } from './match';
import type { ScamSettings } from './settings';

export type PunishContext = {
  message: Message;
  settings: ScamSettings;
  reason: 'phash' | 'ocr';
  detail: string | null;
  imageUrl: string | null;
  phash: string | null;
  startedAt: number;
};

async function sendNotice(channel: any, payload: ReturnType<typeof buildFlagNotice>) {
  try {
    await channel.send(payload);
  } catch (err) {
    logger.warn(`[ScamShield] notice send failed: ${(err as Error).message}`);
  }
}

export async function punishScamHit(ctx: PunishContext): Promise<void> {
  const { message, settings, reason, detail, imageUrl, phash, startedAt } = ctx;
  const guild = message.guild;
  if (!guild) return;

  try {
    await message.delete();
  } catch (err) {
    logger.warn(`[ScamShield] delete failed: ${(err as Error).message}`);
  }

  const deleteLatencySec = Math.max(0, (Date.now() - startedAt) / 1000);
  let actionTaken = settings.action as string;

  const member = await guild.members.fetch(message.author.id).catch(() => null);

  if (settings.action === 'softban') {
    try {
      await guild.members.ban(message.author.id, {
        deleteMessageSeconds: 86400,
        reason: `Scam image (${reason})`,
      });
      await guild.members.unban(message.author.id, `Scam image softban release (${reason})`);
      actionTaken = 'softban';
    } catch (err) {
      logger.warn(`[ScamShield] softban failed: ${(err as Error).message}`);
      actionTaken = 'softban_failed';
      if (member?.moderatable) {
        try {
          await member.timeout(settings.timeoutMs, `Scam image fallback (${reason})`);
          actionTaken = 'timeout_fallback';
        } catch {
          /* ignore */
        }
      }
    }
  } else if (member?.moderatable) {
    try {
      await member.timeout(settings.timeoutMs, `Scam image (${reason})`);
      actionTaken = 'timeout';
    } catch (err) {
      logger.warn(`[ScamShield] timeout failed: ${(err as Error).message}`);
      actionTaken = 'timeout_failed';
    }
  } else {
    actionTaken = 'timeout_skipped';
  }

  if (reason === 'ocr' && phash) {
    await storeOcrAutoHash(guild.id, phash, detail ?? 'ocr_hit').catch(() => {});
  }

  await db
    .insert(scamShieldHits)
    .values({
      guildId: guild.id,
      messageId: message.id,
      channelId: message.channel.id,
      userId: message.author.id,
      reason,
      detail,
      actionTaken,
    })
    .catch(() => {});

  const noticeBase = {
    userId: message.author.id,
    userTag: message.author.tag,
    channelId: message.channel.id,
    action: settings.action,
    timeoutMs: settings.timeoutMs,
    deleteLatencySec,
    imageUrl,
    reason,
    detail,
    messageId: message.id,
    guildId: guild.id,
  };

  const sameLogChannel = settings.logChannelId === message.channel.id;

  if (message.channel.isTextBased() && 'send' in message.channel) {
    await sendNotice(
      message.channel,
      buildFlagNotice({ ...noticeBase, detailed: sameLogChannel }),
    );
  }

  if (settings.logChannelId && !sameLogChannel) {
    const logCh = await guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (logCh && logCh.isTextBased() && 'send' in logCh) {
      await sendNotice(logCh, buildFlagNotice({ ...noticeBase, detailed: true }));
    }
  }
}
