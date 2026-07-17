import type { Guild, User } from 'discord.js';
import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';
import { shouldPunishForCount } from '@/commands/security/antinuke/utils/antinukeLimit';

type ProcessAntinukeAuditOptions = {
  guild: Guild;
  protectionKey: string;
  auditType: AuditLogEvent | number;
  targetId?: string;
  logLabel: string;
  revert?: () => Promise<void>;
};

/**
 * Shared antinuke flow: resolve audit executor → track → punish → optional revert.
 */
export async function processAntinukeAudit(options: ProcessAntinukeAuditOptions) {
  const user = await fetchAuditLogExecutor(options.guild, options.auditType, {
    targetId: options.targetId,
    maxAgeMs: 5000,
  });
  if (!user) return;

  await runAntinukeForUser({
    guild: options.guild,
    user,
    protectionKey: options.protectionKey,
    logLabel: options.logLabel,
    revert: options.revert,
  });
}

export async function runAntinukeForUser(options: {
  guild: Guild;
  user: User;
  protectionKey: string;
  logLabel: string;
  revert?: () => Promise<void>;
}) {
  const { guild, user, protectionKey, logLabel, revert } = options;

  const count = await trackAction(guild.id, user.id, protectionKey);
  const config = await handleAntinuke(guild, user, protectionKey);
  if (!config) return;

  if (!shouldPunishForCount(config, count)) return;

  if (revert) {
    await revert().catch(() => null);
  }

  await applyPunishment(guild, user.id, config.punishment);
  logger.info(`🚨 ${logLabel} → ${user.tag}`);
}
