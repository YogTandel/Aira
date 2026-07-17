import { AuditLogEvent, type Guild } from 'discord.js';

export async function fetchAuditLogEntry(
  guild: Guild,
  auditType: AuditLogEvent,
  targetId?: string,
  timeWindowMs = 10_000,
) {
  try {
    const auditLogs = await guild.fetchAuditLogs({ type: auditType, limit: 5 });
    const now = Date.now();
    const entry = auditLogs.entries.find(
      (e) =>
        (!targetId || e.targetId === targetId) &&
        now - e.createdTimestamp < timeWindowMs,
    );

    return {
      entry: entry ?? null,
      executor: entry?.executor ?? null,
      reason: entry?.reason ?? null,
    };
  } catch {
    return { entry: null, executor: null, reason: null };
  }
}
