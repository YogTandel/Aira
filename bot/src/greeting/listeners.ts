import type { GuildMember, PartialGuildMember } from 'discord.js';

import { getGreetingSettings } from '@/greeting/db/greetingDb';
import { sendGreetingMessage } from '@/greeting/dispatch';
import { logger } from '@/utils/logger';

async function resolveTextChannel(guild: GuildMember['guild'], channelId: string) {
  const cached = guild.channels.cache.get(channelId);
  if (cached?.isTextBased()) return cached;

  const fetched = await guild.channels.fetch(channelId).catch(() => null);
  if (fetched?.isTextBased()) return fetched;
  return null;
}

export async function handleGreetingMemberAdd(member: GuildMember) {
  if (member.user.bot) return;

  try {
    const settings = await getGreetingSettings(member.guild.id);
    const config = settings.welcome;
    if (!config.enabled || !config.channelId) return;

    const channel = await resolveTextChannel(member.guild, config.channelId);
    if (!channel) return;

    await sendGreetingMessage(channel, member, config);
  } catch (err) {
    logger.error('[Greeting] guildMemberAdd failed:', err);
  }
}

export async function handleGreetingMemberRemove(member: PartialGuildMember) {
  if (member.user.bot) return;

  try {
    const settings = await getGreetingSettings(member.guild.id);
    const config = settings.farewell;
    if (!config.enabled || !config.channelId) return;

    const channel = await resolveTextChannel(member.guild, config.channelId);
    if (!channel) return;

    await sendGreetingMessage(channel, member, config);
  } catch (err) {
    logger.error('[Greeting] guildMemberRemove failed:', err);
  }
}
