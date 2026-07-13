import type { GuildMember } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';

import type { tickets } from '@/db/schema';
import { getPanelById } from '@/ticket/db/ticketDb';
import { canManageTickets } from '@/ticket/permissions';
import { parseSupportRoles } from '@/ticket/ticketLog';

type TicketRow = typeof tickets.$inferSelect;

export function canAccessTicket(
  member: GuildMember,
  ticket: TicketRow,
  supportRoleIds: string[] = [],
) {
  if (ticket.openerId === member.id) return true;
  if (canManageTickets(member)) return true;
  if (member.permissions.has(PermissionFlagsBits.ManageChannels)) return true;
  if (supportRoleIds.some((id) => member.roles.cache.has(id))) return true;
  return false;
}

/** Resolve panel support roles then check ticket access. */
export async function canAccessTicketResolved(member: GuildMember, ticket: TicketRow) {
  let supportRoleIds: string[] = [];
  if (ticket.panelId) {
    const panel = await getPanelById(ticket.guildId, ticket.panelId);
    supportRoleIds = parseSupportRoles(panel?.supportRoleIds);
  }
  return canAccessTicket(member, ticket, supportRoleIds);
}

export function canManageTicketAdmin(member: GuildMember) {
  return canManageTickets(member) || member.permissions.has(PermissionFlagsBits.ManageChannels);
}
