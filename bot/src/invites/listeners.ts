import type { Client, Guild, GuildMember, Invite, PartialGuildMember } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';

import {
  fetchAndCacheGuildInvites,
  removeInviteCacheEntry,
  resolveUsedInvite,
  updateInviteCacheEntry,
} from '@/invites/cache';
import {
  creditInviter,
  handleMemberLeave,
  setJoinerAttribution,
} from '@/invites/db';
import { logger } from '@/utils/logger';

export async function bootstrapInviteCache(client: Client) {
  for (const guild of client.guilds.cache.values()) {
    const me = guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageGuild)) continue;
    await fetchAndCacheGuildInvites(guild);
  }
  logger.info('✅ Invite cache bootstrapped');
}

export async function handleInviteCreate(invite: Invite) {
  if (!invite.guild) return;
  const guild = invite.guild as Guild;
  if (!guild.members.me?.permissions.has(PermissionFlagsBits.ManageGuild)) return;
  updateInviteCacheEntry(guild.id, invite);
}

export async function handleInviteDelete(invite: Invite) {
  if (!invite.guild) return;
  removeInviteCacheEntry(invite.guild.id, invite.code);
}

export async function handleInviteMemberAdd(member: GuildMember) {
  if (member.user.bot) return;

  try {
    const me = member.guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageGuild)) return;

    const used = await resolveUsedInvite(member.guild);
    if (!used?.inviterId) return;

    await creditInviter(member.guild.id, used.inviterId, used.code);
    await setJoinerAttribution(member.guild.id, member.id, used.inviterId, used.code);
  } catch (err) {
    logger.error('[Invites] guildMemberAdd failed:', err);
  }
}

export async function handleInviteMemberRemove(member: PartialGuildMember) {
  if (member.user.bot) return;

  try {
    await handleMemberLeave(member.guild.id, member.id);
  } catch (err) {
    logger.error('[Invites] guildMemberRemove failed:', err);
  }
}

export async function handleGuildCreateInvites(guild: Guild) {
  await fetchAndCacheGuildInvites(guild);
}
