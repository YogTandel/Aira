import type { GuildMember } from 'discord.js';

const BAD_WORDS = ['nigger', 'nigga', 'faggot', 'retard'];

export function censorChannelName(name: string, enabled: boolean): string {
  if (!enabled) return name;
  let out = name;
  for (const word of BAD_WORDS) {
    const re = new RegExp(word, 'gi');
    out = out.replace(re, '*'.repeat(word.length));
  }
  return out;
}

export function resolveChannelName(
  template: string,
  member: GuildMember,
  index = 1,
  censor = false,
): string {
  const nick = member.nickname ?? member.user.username;
  const resolved = template
    .replace(/\{owner\}/gi, member.user.username)
    .replace(/\{OWNER_NICKNAME\}/gi, nick)
    .replace(/\{number\}/gi, String(index))
    .trim();

  const name = censorChannelName(resolved || `${member.user.username}'s Channel`, censor);
  return name.slice(0, 100);
}
