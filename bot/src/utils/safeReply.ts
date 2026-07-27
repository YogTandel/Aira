import { getDiscordApiErrorCode } from '@/utils/botPermissions';

/** Discord API code for "the message being replied to no longer exists". */
const UNKNOWN_MESSAGE_CODE = 10008;

export function isUnknownMessageError(err: unknown): boolean {
  if (getDiscordApiErrorCode(err) === UNKNOWN_MESSAGE_CODE) return true;
  const msg = String((err as Error)?.message ?? err ?? '').toLowerCase();
  return msg.includes('unknown message');
}

/**
 * Reply to a message, falling back to a plain channel send when the triggering message
 * was deleted between receipt and reply (Discord API 10008 — the message_reference in
 * the outgoing reply becomes invalid). Keeps prefix/mention responses landing even in
 * that race instead of throwing "Invalid Form Body: message_reference[...UNKNOWN_MESSAGE]".
 */
export async function safeReply(message: any, payload: any) {
  try {
    return await message.reply(payload);
  } catch (err) {
    if (!isUnknownMessageError(err)) throw err;
    return message.channel?.send(payload);
  }
}
