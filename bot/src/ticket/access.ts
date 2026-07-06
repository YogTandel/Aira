import type { GuildMember } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';

import type { tickets } from '@/db/schema';
import { canManageTickets } from '@/ticket/permissions';

type TicketRow = typeof tickets.$inferSelect;

export function canAccessTicket(member: GuildMember, ticket: TicketRow) {
  if (ticket.openerId === member.id) return true;
  if (canManageTickets(member)) return true;
  return member.permissions.has(PermissionFlagsBits.ManageChannels);
}

export function canManageTicketAdmin(member: GuildMember) {
  return canManageTickets(member) || member.permissions.has(PermissionFlagsBits.ManageChannels);
}
