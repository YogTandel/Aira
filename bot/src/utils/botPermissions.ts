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

/** DM body — includes where it failed so the user can ping mods. */
export function formatMissingBotPermissionsDm(options: {
  channel?: any | null;
  botMember?: GuildMember | null;
  guild?: { name?: string | null; id?: string | null } | null;
  commandName?: string | null;
}): string {
  const base = formatMissingBotPermissionsMessage(options.channel, options.botMember);
  const guildName = options.guild?.name?.trim() || 'your server';
  const channelLabel = options.channel?.id
    ? `<#${options.channel.id}>`
    : options.channel?.name
      ? `#${options.channel.name}`
      : 'that channel';
  const commandBit = options.commandName ? ` while running **${options.commandName}**` : '';

  return (
    `${base}\n\n` +
    `${icons.info} This happened in **${guildName}** → ${channelLabel}${commandBit}.\n` +
    `Please tell a moderator to grant **Aira** those permissions (and check role hierarchy if this was a role/mod action).`
  );
}

export async function resolveBotMember(
  guild: any,
  clientUserId?: string,
): Promise<GuildMember | null> {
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

/**
 * Always DM the user who ran the command when the bot hits Missing Permissions,
 * so they can tell mods even if the bot can't post in the channel.
 */
export async function dmUserMissingBotPermissions(options: {
  user: { send?: (payload: any) => Promise<any>; bot?: boolean; id?: string } | null | undefined;
  channel?: any | null;
  guild?: any | null;
  botMember?: GuildMember | null;
  commandName?: string | null;
  /** Optional prebuilt payload (Components V2). Defaults to plain content. */
  buildPayload?: (content: string) => any;
}): Promise<boolean> {
  const user = options.user;
  if (!user || user.bot || typeof user.send !== 'function') return false;

  const content = formatMissingBotPermissionsDm({
    channel: options.channel,
    botMember: options.botMember,
    guild: options.guild,
    commandName: options.commandName,
  });

  const payload = options.buildPayload ? options.buildPayload(content) : { content };

  try {
    await user.send(payload);
    return true;
  } catch {
    return false;
  }
}
