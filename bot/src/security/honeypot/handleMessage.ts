import type { Message } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';

import { logger } from '@/utils/logger';
import { triggerHoneypot } from './manager';
import { getHoneypotSettings } from './settings';

const EXEMPT_PERMISSIONS = [
  PermissionFlagsBits.Administrator,
  PermissionFlagsBits.ManageGuild,
  PermissionFlagsBits.BanMembers,
  PermissionFlagsBits.KickMembers,
];

async function isExempt(message: Message): Promise<boolean> {
  if (message.guild?.ownerId === message.author.id) return true;

  const member = message.member ?? (await message.guild?.members.fetch(message.author.id).catch(() => null));
  if (!member) return false;

  return EXEMPT_PERMISSIONS.some((perm) => member.permissions.has(perm));
}

/** Watches for messages in a configured honeypot trap channel. Returns true if handled. */
export async function handleHoneypotMessage(message: Message): Promise<boolean> {
  try {
    if (!message.guild || message.author?.bot) return false;

    const settings = await getHoneypotSettings(message.guild.id);
    if (!settings.enabled || !settings.channelId || message.channelId !== settings.channelId) {
      return false;
    }

    if (await isExempt(message)) return false;

    await triggerHoneypot(message, settings);
    return true;
  } catch (err) {
    logger.warn(`[Honeypot] handleMessage error: ${(err as Error).message}`);
    return false;
  }
}
