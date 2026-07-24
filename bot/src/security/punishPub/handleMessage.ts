import type { Message } from 'discord.js';
import { ChannelType, PermissionFlagsBits } from 'discord.js';

import { db } from '@/db';
import { and, eq } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';
import { logger } from '@/utils/logger';
import { shouldFlagAdvertisement } from './detect';
import { applyPunishPubSanction } from './punish';
import { getPunishPubSettings, getUserFlags, isPunishPubEnabled, setUserFlags } from './settings';

async function isExempt(message: Message): Promise<boolean> {
  if (!message.guild || message.author.bot) return true;
  if (message.guild.ownerId === message.author.id) return true;

  const member =
    message.member ?? (await message.guild.members.fetch(message.author.id).catch(() => null));
  if (!member) return true;

  if (
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild)
  ) {
    return true;
  }

  const extra = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, message.guild.id), eq(extraOwners.userId, message.author.id)))
    .limit(1);
  if (extra.length > 0) return true;

  return false;
}

/**
 * Anti-advertisement flagging. Returns true when the message was deleted / handled.
 */
export async function handlePunishPubMessage(message: Message): Promise<boolean> {
  try {
    if (!message.guild || message.author?.bot) return false;
    if (message.channel.type !== ChannelType.GuildText) return false;

    const settings = await getPunishPubSettings(message.guild.id);
    if (!isPunishPubEnabled(settings)) return false;
    if (await isExempt(message)) return false;

    const member =
      message.member ?? (await message.guild.members.fetch(message.author.id).catch(() => null));
    if (!member) return false;

    const currentFlags = await getUserFlags(message.guild.id, message.author.id);
    if (currentFlags >= settings.amountMax) {
      await applyPunishPubSanction(message, member, settings.punishment);
      return true;
    }

    const shouldFlag = await shouldFlagAdvertisement(message.content ?? '');
    if (!shouldFlag) return false;

    try {
      await message.delete();
    } catch (err) {
      logger.warn(`[PunishPub] delete failed: ${(err as Error).message}`);
    }

    const newFlags = currentFlags + 1;
    await setUserFlags(message.guild.id, message.author.id, newFlags);

    if (newFlags >= settings.amountMax) {
      await applyPunishPubSanction(message, member, settings.punishment);
    }

    return true;
  } catch (err) {
    logger.warn(`[PunishPub] handleMessage error: ${(err as Error).message}`);
    return false;
  }
}
