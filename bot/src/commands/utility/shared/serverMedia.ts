export type ServerMediaType = 'avatar' | 'banner';

const IMAGE_OPTS = { size: 4096, extension: 'png' as const };

export function getServerMediaUrl(guild: any, type: ServerMediaType): string | null {
  if (type === 'avatar') {
    return guild.iconURL(IMAGE_OPTS);
  }
  return guild.bannerURL(IMAGE_OPTS);
}

export function getServerMediaTitle(type: ServerMediaType) {
  return type === 'avatar' ? 'Server Avatar' : 'Server Banner';
}

export function getServerMediaLabel(type: ServerMediaType) {
  return type === 'avatar' ? 'icon' : 'banner';
}
