import {
  AuditLogEvent,
  Guild,
  PermissionFlagsBits,
  type GuildAuditLogsEntry,
  type User,
} from 'discord.js';

type FetchAuditOptions = {
  limit?: number;
  targetId?: string;
  /** Ignore audit entries older than this (ms). Default 5000. Pass 0 to disable. */
  maxAgeMs?: number;
};

/**
 * Returns a recent audit log entry, or null when unavailable.
 */
export async function fetchAuditLogEntry(
  guild: Guild,
  type: AuditLogEvent | number,
  options?: FetchAuditOptions,
): Promise<GuildAuditLogsEntry | null> {
  const me = guild.members.me;
  if (!me?.permissions.has(PermissionFlagsBits.ViewAuditLog)) {
    return null;
  }

  const logs = await guild
    .fetchAuditLogs({ limit: options?.limit ?? 5, type })
    .catch(() => null);

  if (!logs) return null;

  const entry =
    (options?.targetId
      ? logs.entries.find((e) => e.targetId === options.targetId)
      : undefined) ?? logs.entries.first();

  if (!entry) return null;

  const maxAgeMs = options?.maxAgeMs ?? 5000;
  if (maxAgeMs > 0 && Date.now() - entry.createdTimestamp > maxAgeMs) {
    return null;
  }

  return entry as GuildAuditLogsEntry;
}

/**
 * Returns the executor for a recent audit log entry, or null when audit logs
 * are unavailable (missing View Audit Log, API error, no matching entry).
 */
export async function fetchAuditLogExecutor(
  guild: Guild,
  type: AuditLogEvent | number,
  options?: FetchAuditOptions,
): Promise<User | null> {
  const entry = await fetchAuditLogEntry(guild, type, options);
  const executor = entry?.executor;
  if (!executor || !('tag' in executor)) return null;

  return executor as User;
}
