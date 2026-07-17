import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { processAntinukeAudit } from '@/commands/security/antinuke/utils/processAntinukeAudit';

const PROTECTION_KEY = 'automod_rule';

export async function automodRuleCreateHandler(rule: any) {
  try {
    const guild = rule.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.AutoModerationRuleCreate,
      targetId: rule.id,
      logLabel: 'AutoMod rule create abuse',
      revert: async () => {
        await rule.delete().catch(() => null);
      },
    });
  } catch (err) {
    logger.error('Antinuke automodRuleCreate error:', err);
  }
}

export async function automodRuleUpdateHandler(_oldRule: any, newRule: any) {
  try {
    const guild = newRule.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.AutoModerationRuleUpdate,
      targetId: newRule.id,
      logLabel: 'AutoMod rule update abuse',
    });
  } catch (err) {
    logger.error('Antinuke automodRuleUpdate error:', err);
  }
}

export async function automodRuleDeleteHandler(rule: any) {
  try {
    const guild = rule.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.AutoModerationRuleDelete,
      targetId: rule.id,
      logLabel: 'AutoMod rule delete abuse',
    });
  } catch (err) {
    logger.error('Antinuke automodRuleDelete error:', err);
  }
}
