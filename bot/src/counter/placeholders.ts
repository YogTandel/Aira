import type { Guild } from 'discord.js';
import { ChannelType } from 'discord.js';

import type { MemberCounterType } from '@/db/schema';

export const COUNTER_PLACEHOLDERS: Record<string, MemberCounterType> = {
  '{MemberCount}': 'member',
  '{BotCount}': 'bot',
  '{BoostCount}': 'boost',
  '{RolesCount}': 'role',
  '{ChannelCount}': 'channel',
  '{VoiceCount}': 'voice',
  '{OnlineCount}': 'online',
};

export function detectCounterType(template: string): MemberCounterType | null {
  for (const [placeholder, type] of Object.entries(COUNTER_PLACEHOLDERS)) {
    if (template.includes(placeholder)) return type;
  }
  return null;
}

function formatCount(n: number): string {
  return n.toLocaleString('en-US');
}

export async function resolveCounterValue(guild: Guild, type: MemberCounterType): Promise<number> {
  switch (type) {
    case 'member':
      return guild.memberCount;
    case 'bot':
      return guild.members.cache.filter((m) => m.user.bot).size;
    case 'boost':
      return guild.premiumSubscriptionCount ?? 0;
    case 'role':
      return guild.roles.cache.size;
    case 'channel':
      return guild.channels.cache.size;
    case 'voice': {
      let count = 0;
      for (const ch of guild.channels.cache.values()) {
        if (ch.type === ChannelType.GuildVoice || ch.type === ChannelType.GuildStageVoice) {
          count += (ch as any).members?.size ?? 0;
        }
      }
      return count;
    }
    case 'online':
      return guild.members.cache.filter(
        (m) =>
          m.presence?.status === 'online' ||
          m.presence?.status === 'idle' ||
          m.presence?.status === 'dnd',
      ).size;
    default:
      return guild.memberCount;
  }
}

export async function applyTemplate(guild: Guild, template: string, type: MemberCounterType) {
  const value = formatCount(await resolveCounterValue(guild, type));
  let result = template;

  for (const placeholder of Object.keys(COUNTER_PLACEHOLDERS)) {
    result = result.replaceAll(placeholder, value);
  }

  return result.slice(0, 100);
}
