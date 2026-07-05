import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { whitelist } from '@/db/schema';
import { FIELD_MAP } from '@/commands/security/whitelist/utils/whitelistService';

/**
 * Count user + role mentions in a message (@everyone is handled separately).
 * Parses raw content so repeated pings of the same user are all counted.
 */
export function countMessageMentions(message: any) {
  const content = message.content ?? '';
  const userMentions = content.match(/<@!?\d+>/g)?.length ?? 0;
  const roleMentions = content.match(/<@&\d+>/g)?.length ?? 0;
  return userMentions + roleMentions;
}

/**
 * True if the message contains any ping (@user, @role, or @everyone/@here).
 */
export function hasMentionContent(message: any) {
  if (message.mentions?.everyone) return true;
  return countMessageMentions(message) > 0;
}

/**
 * Mass ping in a single message — e.g. @smoki @smoki @smoki @smoki with limit 3.
 */
export function isMassMentionInOneMessage(message: any, limit: number) {
  if (message.mentions?.everyone) return true;
  if (limit <= 0) return countMessageMentions(message) > 0;
  return countMessageMentions(message) >= limit;
}

/** @deprecated Use hasMentionContent / isMassMentionInOneMessage */
export function isMentionSpam(message: any, limit: number) {
  if (!hasMentionContent(message)) return false;
  if (limit === 0) return true;
  return isMassMentionInOneMessage(message, limit);
}

/**
 * Per-category whitelist (user entry or whitelisted role).
 */
export async function isWhitelistedForProtection(guild: any, userId: string, key: string) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return false;

  const entries = await db.select().from(whitelist).where(eq(whitelist.guildId, guild.id));
  const field = FIELD_MAP[key];
  if (!field) return false;

  for (const entry of entries) {
    const appliesToUser = entry.targetId === userId;
    const appliesToRole = entry.type === 'role' && member.roles.cache.has(entry.targetId);
    if (!appliesToUser && !appliesToRole) continue;

    if (entry.all) return true;
    if (entry[field]) return true;
  }

  return false;
}

/**
 * Whether an action count should trigger punishment for this protection config.
 */
export function shouldPunishForCount(config: { limit: number }, actionCount: number) {
  if (config.limit === 0) return true;
  return actionCount >= config.limit;
}
