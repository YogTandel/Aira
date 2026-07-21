import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import { reactionRoles, roleSelectPanels } from '@/db/schema';

export async function addReactionRole(data: {
  guildId: string;
  messageId: string;
  roleId: string;
  type: 'reaction' | 'button';
  emojiKey: string;
  emojiName?: string | null;
}) {
  await db
    .insert(reactionRoles)
    .values(data)
    .onConflictDoUpdate({
      target: [reactionRoles.messageId, reactionRoles.type, reactionRoles.emojiKey],
      set: {
        roleId: data.roleId,
        emojiName: data.emojiName ?? null,
        enabled: true,
      },
    });
}

export async function getReactionRolesForMessage(messageId: string) {
  return db.select().from(reactionRoles).where(eq(reactionRoles.messageId, messageId));
}

export async function findReactionRole(messageId: string, emojiKey: string, type: 'reaction' | 'button') {
  const rows = await db
    .select()
    .from(reactionRoles)
    .where(
      and(
        eq(reactionRoles.messageId, messageId),
        eq(reactionRoles.emojiKey, emojiKey),
        eq(reactionRoles.type, type),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function removeReactionRole(messageId: string, emojiKey: string, type: 'reaction' | 'button') {
  await db
    .delete(reactionRoles)
    .where(
      and(
        eq(reactionRoles.messageId, messageId),
        eq(reactionRoles.emojiKey, emojiKey),
        eq(reactionRoles.type, type),
      ),
    );
}

export async function upsertRoleSelectOption(data: {
  guildId: string;
  messageId: string;
  roleId: string;
  label: string;
  description?: string | null;
  emoji?: string | null;
  position?: number;
  placeholder?: string | null;
}) {
  await db
    .insert(roleSelectPanels)
    .values(data)
    .onConflictDoUpdate({
      target: [roleSelectPanels.messageId, roleSelectPanels.roleId],
      set: {
        label: data.label,
        description: data.description ?? null,
        emoji: data.emoji ?? null,
        position: data.position ?? 0,
        placeholder: data.placeholder ?? null,
      },
    });
}

export async function getRoleSelectOptions(messageId: string) {
  return db
    .select()
    .from(roleSelectPanels)
    .where(eq(roleSelectPanels.messageId, messageId));
}

export async function setRoleSelectPlaceholder(messageId: string, placeholder: string) {
  const rows = await getRoleSelectOptions(messageId);
  for (const row of rows) {
    await db
      .update(roleSelectPanels)
      .set({ placeholder })
      .where(eq(roleSelectPanels.id, row.id));
  }
}

export async function clearRoleSelectPanel(messageId: string) {
  await db.delete(roleSelectPanels).where(eq(roleSelectPanels.messageId, messageId));
}

export function emojiToKey(emoji: { id: string | null; name?: string | null }) {
  return emoji.id ?? emoji.name ?? '';
}
