import { and, asc, desc, eq, sql } from 'drizzle-orm';

import { db } from '@/db';
import {
  ticketGuildSettings,
  ticketPanelItems,
  ticketPanels,
  tickets,
  ticketStaffStats,
} from '@/db/schema';
import { DEFAULT_NAMING_FORMAT } from '@/ticket/types';
import type { TicketItemDraft, TicketPanelType, TicketStatus } from '@/ticket/types';

export async function countGuildPanels(guildId: string) {
  const rows = await db
    .select({ id: ticketPanels.id })
    .from(ticketPanels)
    .where(eq(ticketPanels.guildId, guildId));
  return rows.length;
}

export async function listGuildPanels(guildId: string) {
  return db.select().from(ticketPanels).where(eq(ticketPanels.guildId, guildId));
}

export async function getPanelByMessageId(guildId: string, messageId: string) {
  const rows = await db
    .select()
    .from(ticketPanels)
    .where(and(eq(ticketPanels.guildId, guildId), eq(ticketPanels.messageId, messageId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPanelItems(panelId: string) {
  return db
    .select()
    .from(ticketPanelItems)
    .where(eq(ticketPanelItems.panelId, panelId))
    .orderBy(asc(ticketPanelItems.position));
}

export async function getPanelById(guildId: string, panelId: string) {
  const rows = await db
    .select()
    .from(ticketPanels)
    .where(and(eq(ticketPanels.guildId, guildId), eq(ticketPanels.id, panelId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function updatePanelMessage(
  guildId: string,
  panelId: string,
  patch: { channelId?: string; messageId?: string },
) {
  await db
    .update(ticketPanels)
    .set({
      ...(patch.channelId !== undefined ? { channelId: patch.channelId } : {}),
      ...(patch.messageId !== undefined ? { messageId: patch.messageId } : {}),
    })
    .where(and(eq(ticketPanels.guildId, guildId), eq(ticketPanels.id, panelId)));
}

export async function updatePanelOpenMode(
  guildId: string,
  panelId: string,
  openMode: 'channel' | 'thread',
) {
  await db
    .update(ticketPanels)
    .set({ openMode })
    .where(and(eq(ticketPanels.guildId, guildId), eq(ticketPanels.id, panelId)));
}

export async function updatePanelSystemMessage(
  guildId: string,
  panelId: string,
  systemMessage: string,
) {
  await db
    .update(ticketPanels)
    .set({ systemMessage: systemMessage.trim() || null })
    .where(and(eq(ticketPanels.guildId, guildId), eq(ticketPanels.id, panelId)));
}

export async function deletePanel(guildId: string, panelId: string) {
  await db.delete(ticketPanelItems).where(eq(ticketPanelItems.panelId, panelId));
  await db
    .delete(ticketPanels)
    .where(and(eq(ticketPanels.guildId, guildId), eq(ticketPanels.id, panelId)));
}

export async function createPanel(input: {
  guildId: string;
  name?: string;
  panelType: TicketPanelType;
  openMode?: 'channel' | 'thread';
  channelId: string;
  messageId: string;
  ticketCategoryId?: string;
  transcriptChannelId?: string;
  logChannelId?: string;
  supportRoleIds?: string[];
  title?: string;
  description?: string;
  panelImageUrl?: string;
  systemMessage?: string;
  createdBy: string;
  items: TicketItemDraft[];
}) {
  const panelId = crypto.randomUUID();

  await db.insert(ticketPanels).values({
    id: panelId,
    guildId: input.guildId,
    name: input.name?.trim() || input.title || 'Panel',
    panelType: input.panelType,
    openMode: input.openMode ?? 'channel',
    channelId: input.channelId,
    messageId: input.messageId,
    ticketCategoryId: input.ticketCategoryId ?? null,
    transcriptChannelId: input.transcriptChannelId ?? null,
    logChannelId: input.logChannelId ?? null,
    supportRoleIds: input.supportRoleIds?.length ?
      JSON.stringify(input.supportRoleIds)
    : null,
    title: input.title ?? null,
    description: input.description ?? null,
    panelImageUrl: input.panelImageUrl ?? null,
    systemMessage: input.systemMessage ?? null,
    createdBy: input.createdBy,
  });

  for (let i = 0; i < input.items.length; i++) {
    const item = input.items[i];
    await db.insert(ticketPanelItems).values({
      panelId,
      label: item.label,
      emoji: item.emoji ?? null,
      description: item.description ?? null,
      categoryName: item.categoryName,
      customMessage: item.customMessage ?? null,
      imageUrl: item.imageUrl ?? null,
      position: i,
    });
  }

  return panelId;
}

export async function getPanelByName(guildId: string, name: string) {
  const rows = await db
    .select()
    .from(ticketPanels)
    .where(eq(ticketPanels.guildId, guildId));
  const needle = name.trim().toLowerCase();
  return (
    rows.find((p) => (p.name || p.title || '').trim().toLowerCase() === needle) ?? null
  );
}

export async function getGuildSettings(guildId: string) {
  const rows = await db
    .select()
    .from(ticketGuildSettings)
    .where(eq(ticketGuildSettings.guildId, guildId))
    .limit(1);
  return (
    rows[0] ?? {
      guildId,
      namingFormat: DEFAULT_NAMING_FORMAT,
      ticketCounter: 0,
    }
  );
}

export async function setNamingFormat(guildId: string, format: string) {
  await db
    .insert(ticketGuildSettings)
    .values({ guildId, namingFormat: format })
    .onConflictDoUpdate({
      target: ticketGuildSettings.guildId,
      set: {
        namingFormat: format,
        updatedAt: sql`(CURRENT_TIMESTAMP)`,
      },
    });
}

export async function nextTicketNumber(guildId: string) {
  await db
    .insert(ticketGuildSettings)
    .values({ guildId, ticketCounter: 1 })
    .onConflictDoUpdate({
      target: ticketGuildSettings.guildId,
      set: {
        ticketCounter: sql`${ticketGuildSettings.ticketCounter} + 1`,
        updatedAt: sql`(CURRENT_TIMESTAMP)`,
      },
    });

  const settings = await getGuildSettings(guildId);
  return settings.ticketCounter ?? 1;
}

export async function getTicketByChannel(channelId: string) {
  const rows = await db
    .select()
    .from(tickets)
    .where(eq(tickets.channelId, channelId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getOpenTicketForUser(guildId: string, userId: string) {
  const rows = await db
    .select()
    .from(tickets)
    .where(
      and(eq(tickets.guildId, guildId), eq(tickets.openerId, userId), eq(tickets.status, 'open')),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function createTicket(input: {
  guildId: string;
  channelId: string;
  openerId: string;
  categoryName: string;
  panelId?: string;
}) {
  const id = crypto.randomUUID();
  await db.insert(tickets).values({
    id,
    guildId: input.guildId,
    channelId: input.channelId,
    openerId: input.openerId,
    categoryName: input.categoryName,
    panelId: input.panelId ?? null,
    status: 'open',
  });
  return id;
}

export async function closeTicket(channelId: string, closedBy: string) {
  await db
    .update(tickets)
    .set({
      status: 'closed',
      closedAt: new Date().toISOString(),
      closedBy,
    })
    .where(eq(tickets.channelId, channelId));
}

export async function deleteTicketRecord(channelId: string) {
  await db.delete(tickets).where(eq(tickets.channelId, channelId));
}

export async function bumpStaffClosed(guildId: string, userId: string) {
  await db
    .insert(ticketStaffStats)
    .values({ guildId, userId, ticketsClosed: 1 })
    .onConflictDoUpdate({
      target: [ticketStaffStats.guildId, ticketStaffStats.userId],
      set: {
        ticketsClosed: sql`${ticketStaffStats.ticketsClosed} + 1`,
        updatedAt: sql`(CURRENT_TIMESTAMP)`,
      },
    });
}

export async function getGuildTicketStats(guildId: string) {
  const rows = await db.select().from(tickets).where(eq(tickets.guildId, guildId));
  const open = rows.filter((r) => r.status === 'open').length;
  const closed = rows.filter((r) => r.status === 'closed').length;
  return { open, closed, total: rows.length };
}

export async function getStaffLeaderboard(guildId: string, limit = 10) {
  return db
    .select()
    .from(ticketStaffStats)
    .where(eq(ticketStaffStats.guildId, guildId))
    .orderBy(desc(ticketStaffStats.ticketsClosed))
    .limit(limit);
}

export async function countTicketsByStatus(guildId: string, status: TicketStatus) {
  const rows = await db
    .select({ id: tickets.id })
    .from(tickets)
    .where(and(eq(tickets.guildId, guildId), eq(tickets.status, status)));
  return rows.length;
}
