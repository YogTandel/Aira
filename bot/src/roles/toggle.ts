import type { GuildMember, Role } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';

export type ToggleResult = { ok: true; added: boolean } | { ok: false; reason: string };

export function canAssignRole(member: GuildMember, role: Role): ToggleResult {
  const me = member.guild.members.me;
  if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return { ok: false, reason: 'I need **Manage Roles** permission.' };
  }

  if (role.id === member.guild.id) {
    return { ok: false, reason: 'Cannot assign @everyone.' };
  }

  if (role.comparePositionTo(me.roles.highest) >= 0) {
    return { ok: false, reason: 'That role is above my highest role.' };
  }

  if (role.comparePositionTo(member.roles.highest) >= 0 && member.id !== member.guild.ownerId) {
    return { ok: false, reason: 'That role is above your highest role.' };
  }

  return { ok: true, added: !member.roles.cache.has(role.id) };
}

export async function toggleMemberRole(member: GuildMember, roleId: string): Promise<ToggleResult> {
  const role = member.guild.roles.cache.get(roleId);
  if (!role) return { ok: false, reason: 'Role not found.' };

  const check = canAssignRole(member, role);
  if (!check.ok) return check;

  if (member.roles.cache.has(role.id)) {
    await member.roles.remove(role, '[Role Panel] User toggled off').catch(() => null);
    return { ok: true, added: false };
  }

  await member.roles.add(role, '[Role Panel] User toggled on').catch(() => null);
  return { ok: true, added: true };
}

export function isDangerousRole(role: Role): boolean {
  return role.permissions.has(PermissionFlagsBits.Administrator);
}
