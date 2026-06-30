import { db } from '@/db';
import { automodSettings, automodWhitelist } from '@/db/schema';
import { and, eq } from 'drizzle-orm';

export type AutomodTriggerType = 'keyword' | 'spam' | 'keyword_preset' | 'mention_spam';
export type AutomodPunishment = 'warn' | 'timeout';

type AutomodAction = {
  type: 'block_message' | 'send_alert' | 'timeout';
  metadata?: { channel_id?: string; duration_seconds?: number };
};

/** ── Rules ─────────────────────────────────────────────────────────────── **/

export async function getAutomodRules(guildId: string) {
  return db.select().from(automodSettings).where(eq(automodSettings.guildId, guildId));
}

export async function isAutomodConfigured(guildId: string): Promise<boolean> {
  const rows = await getAutomodRules(guildId);
  return rows.length > 0;
}

export async function saveAutomodRule(data: {
  guildId: string;
  discordRuleId: string;
  name: string;
  triggerType: AutomodTriggerType;
  triggerMetadata?: object | null;
  actions?: AutomodAction[];
  punishment?: AutomodPunishment;
}) {
  await db.insert(automodSettings).values({
    guildId: data.guildId,
    discordRuleId: data.discordRuleId,
    name: data.name,
    triggerType: data.triggerType,
    triggerMetadata: data.triggerMetadata ?? null,
    actions: data.actions ?? [{ type: 'block_message' }],
    enabled: true,
    punishment: data.punishment ?? 'warn',
  });
}

export async function deleteAutomodRules(guildId: string) {
  await db.delete(automodSettings).where(eq(automodSettings.guildId, guildId));
}

export async function setAutomodRuleDiscordId(id: string, discordRuleId: string) {
  await db.update(automodSettings).set({ discordRuleId }).where(eq(automodSettings.id, id));
}

/** @deprecated Use provisionAutomodRule — creates Discord API rules required for AutoMod badge */
export async function createAutomodRule(guildId: string, triggerType: AutomodTriggerType) {
  const ruleName = {
    spam: 'Anti Spam',
    mention_spam: 'Mention Spam',
    keyword_preset: 'Bad Words Filter',
    keyword: 'Anti Links',
  }[triggerType];

  await db.insert(automodSettings).values({
    guildId,
    discordRuleId: null,
    name: ruleName || triggerType,
    triggerType,
    triggerMetadata: null,
    actions: [{ type: 'block_message' }],
    enabled: true,
    punishment: 'warn',
  });
}

export async function deleteAutomodRule(id: string) {
  await db.delete(automodSettings).where(eq(automodSettings.id, id));
}

export async function setAutomodEnabled(guildId: string, enabled: boolean) {
  await db.update(automodSettings).set({ enabled }).where(eq(automodSettings.guildId, guildId));
}

/** ── Log Channel ─────────────────────────────────────────────────────────── **/

export async function getAutomodLogChannel(guildId: string): Promise<string | null> {
  const rules = await getAutomodRules(guildId);
  for (const rule of rules) {
    const actions = (rule.actions ?? []) as AutomodAction[];
    const alertAction = actions.find((a) => a.type === 'send_alert');
    if (alertAction?.metadata?.channel_id) return alertAction.metadata.channel_id;
  }
  return null;
}

export async function setAutomodLogChannelInDB(guildId: string, channelId: string | null) {
  const rules = await getAutomodRules(guildId);
  for (const rule of rules) {
    const existing = ((rule.actions ?? []) as AutomodAction[]).filter(
      (a) => a.type !== 'send_alert',
    );
    const updated: AutomodAction[] = channelId
      ? [...existing, { type: 'send_alert', metadata: { channel_id: channelId } }]
      : existing;
    await db
      .update(automodSettings)
      .set({ actions: updated })
      .where(eq(automodSettings.id, rule.id));
  }
}

/** ── Punishment ──────────────────────────────────────────────────────────── **/

export async function getAutomodPunishment(guildId: string): Promise<AutomodPunishment> {
  const rules = await getAutomodRules(guildId);
  return (rules[0]?.punishment as AutomodPunishment) ?? 'warn';
}

export async function setAutomodPunishment(guildId: string, punishment: AutomodPunishment) {
  await db.update(automodSettings).set({ punishment }).where(eq(automodSettings.guildId, guildId));
}

/** Set punishment for a single rule identified by its trigger type */
export async function setAutomodRulePunishment(
  guildId: string,
  triggerType: AutomodTriggerType,
  punishment: AutomodPunishment,
) {
  await db
    .update(automodSettings)
    .set({ punishment })
    .where(and(eq(automodSettings.guildId, guildId), eq(automodSettings.triggerType, triggerType)));
}

/** ── Whitelist ───────────────────────────────────────────────────────────── **/

export async function getAutomodWhitelist(guildId: string) {
  return db.select().from(automodWhitelist).where(eq(automodWhitelist.guildId, guildId));
}

export async function isInWhitelist(
  guildId: string,
  type: 'user' | 'role',
  targetId: string,
): Promise<boolean> {
  const rows = await db
    .select()
    .from(automodWhitelist)
    .where(
      and(
        eq(automodWhitelist.guildId, guildId),
        eq(automodWhitelist.type, type),
        eq(automodWhitelist.targetId, targetId),
      ),
    );
  return rows.length > 0;
}

export async function addToAutomodWhitelist(
  guildId: string,
  type: 'user' | 'role',
  targetId: string,
) {
  await db.insert(automodWhitelist).values({ guildId, type, targetId }).onConflictDoNothing();
}

export async function removeFromAutomodWhitelist(
  guildId: string,
  type: 'user' | 'role',
  targetId: string,
) {
  await db
    .delete(automodWhitelist)
    .where(
      and(
        eq(automodWhitelist.guildId, guildId),
        eq(automodWhitelist.type, type),
        eq(automodWhitelist.targetId, targetId),
      ),
    );
}

/** ── Exempt Roles (Discord sync helper) ─────────────────────────────────── **/

export async function addExemptRoleToAllRules(guildId: string, roleId: string) {
  const rules = await getAutomodRules(guildId);
  for (const rule of rules) {
    const existing = rule.exemptRoles ?? [];
    if (existing.includes(roleId)) continue;
    await db
      .update(automodSettings)
      .set({ exemptRoles: [...existing, roleId] })
      .where(eq(automodSettings.id, rule.id));
  }
}

export async function removeExemptRoleFromAllRules(guildId: string, roleId: string) {
  const rules = await getAutomodRules(guildId);
  for (const rule of rules) {
    const existing = rule.exemptRoles ?? [];
    await db
      .update(automodSettings)
      .set({ exemptRoles: existing.filter((id) => id !== roleId) })
      .where(eq(automodSettings.id, rule.id));
  }
}

/** Sync Discord AutoMod rule permissions back to database */
export async function syncDiscordAutomodRulesToDB(guild: any, guildId: string) {
  try {
    const discordRules = await guild.autoModerationRules.fetch();
    const dbRules = await getAutomodRules(guildId);

    for (const dbRule of dbRules) {
      if (!dbRule.discordRuleId) continue;

      const discordRule = discordRules.get(dbRule.discordRuleId);
      if (!discordRule) continue;

      // Sync exempt roles from Discord back to database
      const exemptRoles = discordRule.exemptRoles?.map((r: any) => r.id) ?? [];
      const exemptChannels = discordRule.exemptChannels?.map((c: any) => c.id) ?? [];

      await db
        .update(automodSettings)
        .set({
          exemptRoles,
          exemptChannels: exemptChannels.length > 0 ? exemptChannels : null,
        })
        .where(eq(automodSettings.id, dbRule.id));
    }
  } catch (error) {
    console.error('Failed to sync Discord AutoMod rules to DB:', error);
  }
}
