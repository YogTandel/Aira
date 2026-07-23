import { PermissionFlagsBits, type GuildChannel, type GuildMember } from 'discord.js';

import { icons } from '@/utils/icons';

/** Discord API codes for "bot can't do that here". */
export const MISSING_PERMISSION_CODES = new Set([50013, 50001]);

/** Channel perms Aira typically needs to reply (Components V2 + embeds/files). */
const ESSENTIAL_CHANNEL_PERMS = [
  { bit: PermissionFlagsBits.ViewChannel, name: 'VIEW_CHANNEL' },
  { bit: PermissionFlagsBits.SendMessages, name: 'SEND_MESSAGES' },
  { bit: PermissionFlagsBits.EmbedLinks, name: 'EMBED_LINKS' },
  { bit: PermissionFlagsBits.AttachFiles, name: 'ATTACH_FILES' },
  { bit: PermissionFlagsBits.ReadMessageHistory, name: 'READ_MESSAGE_HISTORY' },
  { bit: PermissionFlagsBits.UseExternalEmojis, name: 'USE_EXTERNAL_EMOJIS' },
] as const;

export function getDiscordApiErrorCode(err: unknown): number | undefined {
  const e = err as Record<string, any> | null | undefined;
  return e?.code ?? e?.rawError?.code;
}

export function isMissingPermissionError(err: unknown): boolean {
  const code = getDiscordApiErrorCode(err);
  if (code !== undefined && MISSING_PERMISSION_CODES.has(code)) return true;

  const msg = String((err as Error)?.message ?? err ?? '').toLowerCase();
  return msg.includes('missing permissions') || msg.includes('missing access');
}

/** Names of essential channel perms the bot is missing in this channel. */
export function listMissingEssentialChannelPerms(
  channel: any,
  botMember: GuildMember | null | undefined,
): string[] {
  if (!botMember || !channel?.permissionsFor) return [];

  try {
    const perms = channel.permissionsFor(botMember);
    if (!perms) return ESSENTIAL_CHANNEL_PERMS.map((p) => p.name);

    return ESSENTIAL_CHANNEL_PERMS.filter((p) => !perms.has(p.bit)).map((p) => p.name);
  } catch {
    return [];
  }
}

/**
 * User-facing message like:
 * "I am missing the following essential permission(s) in this channel: VIEW_CHANNEL. Please grant them to proceed."
 */
export function formatMissingBotPermissionsMessage(
  channel?: GuildChannel | any | null,
  botMember?: GuildMember | null,
): string {
  const missing = channel && botMember ? listMissingEssentialChannelPerms(channel, botMember) : [];

  if (missing.length) {
    return (
      `${icons.cross} I am missing the following essential permission(s) in this channel: ` +
      `**${missing.join(', ')}**. Please grant them to proceed.`
    );
  }

  return (
    `${icons.cross} I am missing permissions to do that in this channel. ` +
    `Please check my role permissions (and role hierarchy for role actions) and try again.`
  );
}

export async function resolveBotMember(guild: any, clientUserId?: string): Promise<GuildMember | null> {
  if (!guild) return null;
  try {
    const me = guild.members?.me;
    if (me) return me;
    if (clientUserId) {
      return (await guild.members.fetch(clientUserId).catch(() => null)) ?? null;
    }
  } catch {
    /* ignore */
  }
  return null;
}
