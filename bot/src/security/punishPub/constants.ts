export type PunishPubPunishment = 'ban' | 'kick' | 'mute';

export const PUNISH_PUB_ACCENT = 0xc45c26;

export const MAX_FLAG_AMOUNT = 50;
export const DEFAULT_FLAG_AMOUNT = 3;
export const DEFAULT_PUNISHMENT: PunishPubPunishment = 'mute';
/** Mute duration when punishment is mute (matches scam shield default). */
export const MUTE_DURATION_MS = 600_000;

export const LINK_WHITELIST = [
  'giphy.com',
  'tenor.com',
  'imgur.com',
  'gyazo.com',
  'ezgif.com',
  'reddit.com',
  'tumblr.com',
  'twitter.com',
  'flickr.com',
  'postimages.org',
  'imagebam.com',
  'x.com',
  'youtube.com',
  'youtu.be',
  'github.com',
  'gitlab.com',
  'cdn.discordapp.com',
  'media.discordapp.net',
  'streamable.com',
  'files.catbox.moe',
  '0x0.st',
] as const;

export function isPunishPubPunishment(value: string | null | undefined): value is PunishPubPunishment {
  return value === 'ban' || value === 'kick' || value === 'mute';
}
