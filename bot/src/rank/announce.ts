import type { GuildMember } from 'discord.js';

export const DEFAULT_LEVEL_UP_MESSAGE = '🎉 {mention} just reached level **{level}**!';

export function buildLevelUpMessage(
  template: string | null,
  member: GuildMember,
  level: number,
): string {
  const text = template && template.trim().length > 0 ? template : DEFAULT_LEVEL_UP_MESSAGE;

  return text
    .replaceAll('{user}', member.user.username)
    .replaceAll('{mention}', `<@${member.id}>`)
    .replaceAll('{level}', String(level))
    .replaceAll('{server}', member.guild.name);
}
