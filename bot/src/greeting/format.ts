import type { GuildMember, PartialGuildMember } from 'discord.js';

type GreetingMember = GuildMember | PartialGuildMember;

function formatLongDate(date: Date) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function resolveDynamicUrl(url: string | null | undefined, member: GreetingMember) {
  if (!url) return '';
  const guild = member.guild;
  const user = member.user;
  return url
    .replaceAll('{server_icon}', guild.iconURL({ size: 256 }) ?? '')
    .replaceAll('{user_icon}', user.displayAvatarURL({ size: 256 }))
    .replaceAll('{user_avatar}', user.displayAvatarURL({ size: 256 }))
    .replaceAll('{avatar}', user.displayAvatarURL({ size: 256 }));
}

export function parseGreetingText(text: string | null | undefined, member: GreetingMember) {
  if (!text) return text ?? '';

  const guild = member.guild;
  const user = member.user;
  const mention = `<@${user.id}>`;
  const joinDate = 'joinedAt' in member && member.joinedAt ? member.joinedAt : new Date();
  const createDate = user.createdAt;

  return text
    .replaceAll(/\\n/g, '\n')
    .replaceAll('{mention}', mention)
    .replaceAll('{user}', mention)
    .replaceAll('{user_name}', user.username)
    .replaceAll('{user_display}', 'displayName' in member ? member.displayName : user.username)
    .replaceAll('{user_id}', user.id)
    .replaceAll('{user_avatar}', user.displayAvatarURL({ size: 256 }))
    .replaceAll('{avatar}', user.displayAvatarURL({ size: 256 }))
    .replaceAll('{server}', guild.name)
    .replaceAll('{server_name}', guild.name)
    .replaceAll('{server_id}', guild.id)
    .replaceAll('{server_icon}', guild.iconURL({ size: 256 }) ?? '')
    .replaceAll('{count}', String(guild.memberCount))
    .replaceAll('{member_count}', String(guild.memberCount))
    .replaceAll('{server_memberCount}', String(guild.memberCount))
    .replaceAll('{server_ownerId}', guild.ownerId)
    .replaceAll('{server_owner}', `<@${guild.ownerId}>`)
    .replaceAll('{joindate}', formatLongDate(joinDate))
    .replaceAll('{user_createdate}', formatLongDate(createDate))
    .replaceAll(
      '{user_created:at}',
      `<t:${Math.round(user.createdTimestamp / 1000)}:R>`,
    );
}

export function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isHexColor(value: string) {
  return /^#[0-9A-F]{6}$/i.test(value);
}
