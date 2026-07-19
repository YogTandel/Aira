import type { Message } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';
import { db } from '@/db';
import { and, eq } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';
import { logger } from '@/utils/logger';
import { MAX_CONCURRENT_SCANS_PER_GUILD } from './constants';
import { extractTextFromImage } from './ocr';
import { findOcrMatch, findPhashMatch } from './match';
import { computePhash, downloadImageBuffer } from './phash';
import { punishScamHit } from './punish';
import { getScamSettings, isScamShieldEnabled } from './settings';

const concurrent = new Map<string, number>();

function collectImageUrls(message: Message): string[] {
  const urls: string[] = [];
  for (const att of message.attachments.values()) {
    if (att.contentType?.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(att.name || '')) {
      if (att.url) urls.push(att.url);
    }
  }
  for (const emb of message.embeds) {
    if (emb.image?.url) urls.push(emb.image.url);
    if (emb.thumbnail?.url) urls.push(emb.thumbnail.url);
  }
  return [...new Set(urls)].slice(0, 3);
}

async function isExempt(message: Message): Promise<boolean> {
  if (!message.guild || message.author.bot) return true;
  if (message.guild.ownerId === message.author.id) return true;

  const member = message.member ?? (await message.guild.members.fetch(message.author.id).catch(() => null));
  if (!member) return true;
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  const extra = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, message.guild.id), eq(extraOwners.userId, message.author.id)))
    .limit(1);
  if (extra.length > 0) return true;

  return false;
}

/**
 * Scan message for scam images. Returns true if handled (caller may still continue).
 */
export async function handleScamMessage(message: Message): Promise<boolean> {
  try {
    if (!message.guild || message.author?.bot) return false;

    const imageUrls = collectImageUrls(message);
    if (imageUrls.length === 0) return false;

    const settings = await getScamSettings(message.guild.id);
    if (!isScamShieldEnabled(settings)) return false;
    if (await isExempt(message)) return false;

    const running = concurrent.get(message.guild.id) ?? 0;
    if (running >= MAX_CONCURRENT_SCANS_PER_GUILD) return false;
    concurrent.set(message.guild.id, running + 1);

    const startedAt = Date.now();

    try {
      for (const url of imageUrls) {
        const buf = await downloadImageBuffer(url);
        if (!buf) continue;

        const phash = await computePhash(buf);
        if (phash) {
          const match = await findPhashMatch(phash, message.guild.id, settings.hashDistance);
          if (match) {
            await punishScamHit({
              message,
              settings,
              reason: 'phash',
              detail: `distance=${match.distance}${match.label ? ` label=${match.label}` : ''}`,
              imageUrl: url,
              phash,
              startedAt,
            });
            return true;
          }
        }

        if (settings.flagging !== 'hash_ocr') continue;

        const ocrText = await extractTextFromImage(buf);
        if (!ocrText) continue;

        const keyword = findOcrMatch(ocrText);
        if (!keyword) continue;

        await punishScamHit({
          message,
          settings,
          reason: 'ocr',
          detail: keyword,
          imageUrl: url,
          phash,
          startedAt,
        });
        return true;
      }
    } finally {
      const cur = concurrent.get(message.guild.id) ?? 1;
      if (cur <= 1) concurrent.delete(message.guild.id);
      else concurrent.set(message.guild.id, cur - 1);
    }

    return false;
  } catch (err) {
    logger.warn(`[ScamShield] scan error: ${(err as Error).message}`);
    return false;
  }
}
