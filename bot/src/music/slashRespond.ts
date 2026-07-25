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

/** Unknown interaction (10062) or already acknowledged (40060) — benign race / double-ack. */
export function isUnknownInteractionError(err: unknown) {
  const code = (err as { code?: number })?.code;
  return code === 10062 || code === 40060;
}

export async function safeDeferUpdate(interaction: any) {
  if (interaction.deferred || interaction.replied) return false;
  try {
    await interaction.deferUpdate();
    return true;
  } catch (err) {
    if (isUnknownInteractionError(err)) return false;
    throw err;
  }
}

export async function safeDeferReply(
  interaction: any,
  options?: { flags?: number; ephemeral?: boolean },
) {
  if (interaction.deferred || interaction.replied) return false;
  try {
    // Default to Components V2 — Discord rejects Containers on editReply if defer omitted the flag.
    const flags =
      options?.flags ??
      (options?.ephemeral
        ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
        : MessageFlags.IsComponentsV2);

    await interaction.deferReply({
      flags,
    });
    return true;
  } catch (err) {
    if (isUnknownInteractionError(err)) return false;
    throw err;
  }
}
