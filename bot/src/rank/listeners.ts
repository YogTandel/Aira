import type { Message } from 'discord.js';

import { buildLevelUpMessage } from '@/rank/announce';
import { getGuildSettings } from '@/rank/db';
import { applyLevelRoles } from '@/rank/roles';
import { grantXp } from '@/rank/xp';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { logger } from '@/utils/logger';

export async function handleRankMessage(message: Message): Promise<void> {
  if (!message.guild || !message.member || message.author.bot) return;
  if (!message.content || !message.content.trim()) return;

  try {
    const settings = await getGuildSettings(message.guild.id);
    if (!settings.enabled) return;
    if (settings.ignoreChannels.includes(message.channel.id)) return;

    const prefix = await getGuildPrefix(message.guild.id);
    if (prefix && message.content.startsWith(prefix)) return;

    const result = await grantXp(message.guild.id, message.author.id, settings.xpCooldownMs);
    if (!result.granted || !result.leveledUp) return;

    await applyLevelRoles(message.member, result.newLevel, settings.levelRoles);

    if (!settings.announceEnabled) return;

    const me = message.guild.members.me;
    const targetChannel = settings.announceChannelId
      ? await message.guild.channels.fetch(settings.announceChannelId).catch(() => null)
      : message.channel;

    if (!targetChannel || !('send' in targetChannel)) return;
    if (me && 'permissionsFor' in targetChannel) {
      const perms = targetChannel.permissionsFor(me);
      if (perms && !perms.has('SendMessages')) return;
    }

    const content = buildLevelUpMessage(settings.message, message.member, result.newLevel);
    await (targetChannel as any).send({ content }).catch(() => null);
  } catch (err) {
    logger.error('[Rank] messageCreate handler failed:', err);
  }
}
