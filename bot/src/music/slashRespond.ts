import { MessageFlags } from 'discord.js';

export const MUSIC_SLASH_ACK_FLAGS = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
export const MUSIC_SLASH_FILE_ACK_FLAGS = MessageFlags.Ephemeral;

export function isMusicSlash(source: any) {
  return typeof source.deferReply === 'function';
}

export async function ackMusicSlash(
  source: any,
  flags: number = MUSIC_SLASH_ACK_FLAGS,
) {
  if (!isMusicSlash(source) || source.deferred || source.replied) return false;
  await source.deferReply({ flags });
  return true;
}

export function respondMusic(source: any, payload: any) {
  if (isMusicSlash(source)) {
    if (source.deferred || source.replied) {
      return source.editReply(payload);
    }
    return source.reply(payload);
  }
  return source.reply(payload);
}

export function isUnknownInteractionError(err: unknown) {
  return (err as { code?: number })?.code === 10062;
}
