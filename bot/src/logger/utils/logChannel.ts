import { PermissionFlagsBits, type Guild, type SendableChannels } from 'discord.js';

import { channelIdForEvent, getLoggerSettings } from '@/logger/db/loggerDb';
import type { LoggerEventType } from '@/logger/types';

export async function resolveLogChannel(
  guild: Guild,
  event: LoggerEventType,
): Promise<SendableChannels | null> {
  const settings = await getLoggerSettings(guild.id);
  if (!settings.enabled) return null;

  const channelId = channelIdForEvent(settings, event);
  if (!channelId) return null;

  const channel =
    guild.channels.cache.get(channelId) ??
    (await guild.channels.fetch(channelId).catch(() => null));

  if (!channel?.isTextBased() || !('send' in channel)) return null;

  const me = guild.members.me;
  if (!me?.permissionsIn(channel).has(PermissionFlagsBits.SendMessages)) return null;

  return channel as SendableChannels;
}
