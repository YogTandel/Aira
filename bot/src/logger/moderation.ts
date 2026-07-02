import { AuditLogEvent } from 'discord.js';

import { sendGuildLog } from '@/logger/dispatch';
import { fmtExecutor, fmtUser } from '@/logger/format';

const recentModLogs = new Set<string>();

function claimLog(guildId: string, action: string, targetId: string, entryId?: string) {
  const keys = [`${guildId}:${action}:${targetId}`];
  if (entryId) keys.push(`${guildId}:entry:${entryId}`);

  if (keys.some((key) => recentModLogs.has(key))) return false;

  for (const key of keys) {
    recentModLogs.add(key);
    setTimeout(() => recentModLogs.delete(key), 15_000);
  }

  return true;
}

export function wasModerationLogged(guildId: string, action: string, targetId: string) {
  return recentModLogs.has(`${guildId}:${action}:${targetId}`);
}

export function tryClaimModerationLog(guildId: string, action: string, targetId: string) {
  return claimLog(guildId, action, targetId);
}

async function resolveUser(guild: any, entry: any) {
  if (entry.target?.id && (entry.target.tag || entry.target.username)) {
    return entry.target;
  }
  const id = entry.targetId ?? entry.target?.id;
  if (!id) return null;
  return guild.client.users.fetch(id).catch(() => null);
}

function botTag(user: any) {
  return user?.bot ? ' `(bot)`' : '';
}

export async function handleLoggerAuditLogEntry(entry: any, guild: any) {
  try {
    if (!guild || !entry) return;

    const targetId = entry.targetId ?? entry.target?.id;
    if (!targetId) return;

    if (entry.action === AuditLogEvent.MemberKick) {
      if (!claimLog(guild.id, 'kick', targetId, entry.id)) return;

      const user = await resolveUser(guild, entry);
      if (!user) return;

      await sendGuildLog(guild, 'moderation', 'Member Kicked', [
        `**User:** ${fmtUser(user)}${botTag(user)}`,
        `**Moderator:** ${fmtExecutor(entry.executor)}`,
        `**Reason:** ${entry.reason || 'No reason provided'}`,
      ]);
      return;
    }

    if (entry.action === AuditLogEvent.MemberBanAdd) {
      if (!claimLog(guild.id, 'ban', targetId, entry.id)) return;

      const user = await resolveUser(guild, entry);
      if (!user) return;

      await sendGuildLog(guild, 'moderation', 'Member Banned', [
        `**User:** ${fmtUser(user)}${botTag(user)}`,
        `**Moderator:** ${fmtExecutor(entry.executor)}`,
        `**Reason:** ${entry.reason || 'No reason provided'}`,
      ]);
      return;
    }

    if (entry.action === AuditLogEvent.MemberBanRemove) {
      if (!claimLog(guild.id, 'unban', targetId, entry.id)) return;

      const user = await resolveUser(guild, entry);
      if (!user) return;

      await sendGuildLog(guild, 'moderation', 'Member Unbanned', [
        `**User:** ${fmtUser(user)}${botTag(user)}`,
        `**Moderator:** ${fmtExecutor(entry.executor)}`,
      ]);
      return;
    }

    if (entry.action === AuditLogEvent.MemberUpdate) {
      const timeoutChange = entry.changes?.find(
        (change: any) => change.key === 'communication_disabled_until',
      );
      if (!timeoutChange) return;

      const user = await resolveUser(guild, entry);
      if (!user) return;

      if (!timeoutChange.new) {
        if (!claimLog(guild.id, 'untimeout', targetId, entry.id)) return;
        await sendGuildLog(guild, 'moderation', 'Timeout Removed', [
          `**User:** ${fmtUser(user)}${botTag(user)}`,
          `**Moderator:** ${fmtExecutor(entry.executor)}`,
        ]);
        return;
      }

      if (!claimLog(guild.id, 'timeout', targetId, entry.id)) return;
      const until = new Date(timeoutChange.new);
      await sendGuildLog(guild, 'moderation', 'Member Timed Out', [
        `**User:** ${fmtUser(user)}${botTag(user)}`,
        `**Moderator:** ${fmtExecutor(entry.executor)}`,
        `**Until:** <t:${Math.floor(until.getTime() / 1000)}:F>`,
        `**Reason:** ${entry.reason || 'No reason provided'}`,
      ]);
    }
  } catch {
    // ignore
  }
}
