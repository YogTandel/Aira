import { icons } from '@/utils/icons';

export type ProfileMediaType = 'avatar' | 'banner';
export type ProfileMediaView = 'server' | 'global';

const IMAGE_OPTS = { size: 4096, extension: 'png' as const };

export function resolveTargetUser(source: any, explicitUser?: any) {
  return explicitUser ?? source.user ?? source.author;
}

export async function fetchProfileContext(client: any, guild: any, userId: string) {
  const user = await client.users.fetch(userId, { force: true });

  let member: any = null;
  if (guild) {
    member = await guild.members.fetch(userId).catch(() => null);
  }

  return { user, member };
}

export function hasServerAsset(type: ProfileMediaType, member: any) {
  if (!member) return false;
  return type === 'avatar' ? Boolean(member.avatar) : Boolean(member.banner);
}

export function hasGlobalAsset(type: ProfileMediaType, user: any) {
  if (type === 'avatar') return true;
  return Boolean(user.banner);
}

export function getMediaUrl(
  type: ProfileMediaType,
  view: ProfileMediaView,
  user: any,
  member: any | null,
): string | null {
  if (view === 'server' && member) {
    if (type === 'avatar') {
      return member.avatar ? member.avatarURL(IMAGE_OPTS) : null;
    }
    return member.banner ? member.bannerURL(IMAGE_OPTS) : null;
  }

  if (type === 'avatar') {
    return user.displayAvatarURL(IMAGE_OPTS);
  }

  return user.bannerURL?.(IMAGE_OPTS) ?? null;
}

export function getDefaultView(type: ProfileMediaType, user: any, member: any | null): ProfileMediaView {
  if (member && hasServerAsset(type, member)) return 'server';
  return 'global';
}

export function getViewLabel(type: ProfileMediaType, view: ProfileMediaView) {
  if (view === 'server') {
    return type === 'avatar' ? 'Server Avatar' : 'Server Banner';
  }
  return type === 'avatar' ? 'Global Avatar' : 'Global Banner';
}

export function getTypeTitle(type: ProfileMediaType) {
  return type === 'avatar' ? 'Avatar' : 'Banner';
}

/** Plain-text display name */
export function formatUserLabel(user: any) {
  return user.globalName ?? user.username ?? 'Unknown User';
}

export function formatUserDisplay(user: any, mentionUser: boolean) {
  if (mentionUser) return `<@${user.id}>`;
  return `**${formatUserLabel(user)}**`;
}

export function buildNoMediaMessage(type: ProfileMediaType, user: any, mentionUser = false) {
  const label = type === 'avatar' ? 'avatar' : 'banner';
  return `${icons.cross} **No ${getTypeTitle(type)}**\n\n> ${formatUserDisplay(user, mentionUser)} does not have a ${label} set.`;
}

export function parseProfileMediaId(customId: string) {
  // profile_media:avatar:USER_ID:GUILD_ID:VIEW
  const parts = customId.split(':');
  if (parts.length < 5 || parts[0] !== 'profile_media') return null;

  const type = parts[1] as ProfileMediaType;
  if (type !== 'avatar' && type !== 'banner') return null;

  const view = parts[4] as ProfileMediaView;
  if (view !== 'server' && view !== 'global') return null;

  return {
    type,
    userId: parts[2],
    guildId: parts[3] === 'dm' ? null : parts[3],
    view,
    mentionUser: parts[5] === '1',
  };
}

export function buildProfileMediaButtonId(
  type: ProfileMediaType,
  userId: string,
  guildId: string | null,
  view: ProfileMediaView,
  mentionUser = false,
) {
  return `profile_media:${type}:${userId}:${guildId ?? 'dm'}:${view}:${mentionUser ? '1' : '0'}`;
}
