import {
  Guild,
  GuildMember,
  OverwriteType,
  PermissionFlagsBits,
  VoiceChannel,
  type GuildBasedChannel,
  type OverwriteResolvable,
} from 'discord.js';

import type { PrivacyMode, TempVoiceGuildSettings, TempVoiceSession } from '@/tempvoice/types';

const OWNER_PERMS = [
  PermissionFlagsBits.Connect,
  PermissionFlagsBits.Speak,
  PermissionFlagsBits.Stream,
  PermissionFlagsBits.UseVAD,
  PermissionFlagsBits.ManageChannels,
  PermissionFlagsBits.MoveMembers,
  PermissionFlagsBits.MuteMembers,
  PermissionFlagsBits.DeafenMembers,
  PermissionFlagsBits.ViewChannel,
];

export function buildSyncedOverwrites(
  guild: Guild,
  settings: TempVoiceGuildSettings,
): OverwriteResolvable[] {
  if (settings.permissionSync === 'none') return [];

  let source: GuildBasedChannel | null = null;

  if (settings.permissionSync === 'creator' && settings.creatorChannelId) {
    source = guild.channels.cache.get(settings.creatorChannelId) ?? null;
  } else if (settings.categoryId) {
    source = guild.channels.cache.get(settings.categoryId) ?? null;
  }

  if (!source || !('permissionOverwrites' in source)) return [];

  return source.permissionOverwrites.cache.map((ow) => ({
    id: ow.id,
    allow: ow.allow,
    deny: ow.deny,
    type: ow.type,
  }));
}

export async function applyOwnerPermissions(
  channel: VoiceChannel,
  ownerId: string,
) {
  await channel.permissionOverwrites.edit(ownerId, {
    Connect: true,
    Speak: true,
    Stream: true,
    UseVAD: true,
    ManageChannels: true,
    MoveMembers: true,
    MuteMembers: true,
    DeafenMembers: true,
    ViewChannel: true,
  });
}

export async function applyAccessRoles(
  channel: VoiceChannel,
  roleIds: string[],
) {
  for (const roleId of roleIds) {
    if (!channel.guild.roles.cache.has(roleId)) continue;
    await channel.permissionOverwrites.edit(roleId, {
      Connect: true,
      ViewChannel: true,
    });
  }
}

export async function applyPrivacyOverwrites(
  channel: VoiceChannel,
  session: TempVoiceSession,
) {
  const everyoneId = channel.guild.roles.everyone.id;

  if (session.privacy === 'public') {
    await channel.permissionOverwrites.edit(everyoneId, {
      Connect: true,
      ViewChannel: true,
    });
  } else if (session.privacy === 'locked') {
    await channel.permissionOverwrites.edit(everyoneId, {
      Connect: false,
      ViewChannel: true,
    });
  } else {
    await channel.permissionOverwrites.edit(everyoneId, {
      Connect: false,
      ViewChannel: false,
    });
  }

  await applyOwnerPermissions(channel, session.ownerId);

  for (const userId of session.trustedUserIds) {
    await channel.permissionOverwrites.edit(userId, {
      Connect: true,
      ViewChannel: true,
    });
  }

  for (const userId of session.blockedUserIds) {
    await channel.permissionOverwrites.edit(userId, {
      Connect: false,
    });
  }
}

export async function setUserTrust(
  channel: VoiceChannel,
  userId: string,
  trusted: boolean,
) {
  if (trusted) {
    await channel.permissionOverwrites.edit(userId, {
      Connect: true,
      ViewChannel: true,
    });
  } else {
    await channel.permissionOverwrites.delete(userId).catch(() => undefined);
  }
}

export async function setUserBlocked(
  channel: VoiceChannel,
  userId: string,
  blocked: boolean,
) {
  if (blocked) {
    await channel.permissionOverwrites.edit(userId, {
      Connect: false,
    });
  } else {
    await channel.permissionOverwrites.delete(userId).catch(() => undefined);
  }
}

export function canJoinChannel(
  member: GuildMember,
  session: TempVoiceSession,
): { ok: boolean; reason?: string } {
  if (session.blockedUserIds.includes(member.id)) {
    return { ok: false, reason: 'You are blocked from this channel.' };
  }

  if (session.privacy === 'public') return { ok: true };

  if (member.id === session.ownerId) return { ok: true };
  if (session.trustedUserIds.includes(member.id)) return { ok: true };

  if (session.privacy === 'locked') {
    return { ok: false, reason: 'This channel is locked. Ask the owner for access or use `/tempvoice join`.' };
  }

  return { ok: false, reason: 'This channel is hidden.' };
}

export function privacyLabel(mode: PrivacyMode) {
  if (mode === 'locked') return 'Locked';
  if (mode === 'hidden') return 'Hidden';
  return 'Public';
}

export const RTC_REGIONS = [
  { label: 'Automatic', value: 'automatic' },
  { label: 'Brazil', value: 'brazil' },
  { label: 'Hong Kong', value: 'hongkong' },
  { label: 'India', value: 'india' },
  { label: 'Japan', value: 'japan' },
  { label: 'Rotterdam', value: 'rotterdam' },
  { label: 'Singapore', value: 'singapore' },
  { label: 'South Africa', value: 'southafrica' },
  { label: 'Sydney', value: 'sydney' },
  { label: 'US Central', value: 'us-central' },
  { label: 'US East', value: 'us-east' },
  { label: 'US South', value: 'us-south' },
  { label: 'US West', value: 'us-west' },
] as const;

export function ownerPermissionBits() {
  return OWNER_PERMS;
}

export function overwriteTypeMember() {
  return OverwriteType.Member;
}
