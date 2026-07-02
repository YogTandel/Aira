import type { GuildMember, VoiceBasedChannel } from 'discord.js';

import { getTempVoiceSession } from '@/tempvoice/db/tempvoiceDb';
import type { TempVoiceSession } from '@/tempvoice/types';

export async function getMemberTempSession(
  member: GuildMember,
): Promise<{ channel: VoiceBasedChannel; session: TempVoiceSession } | null> {
  const channel = member.voice.channel;
  if (!channel) return null;

  const session = await getTempVoiceSession(channel.id);
  if (!session) return null;

  return { channel, session };
}

export async function isTempVoiceChannel(channelId: string) {
  const session = await getTempVoiceSession(channelId);
  return Boolean(session);
}

export function memberOwnsSession(member: GuildMember, session: TempVoiceSession) {
  return session.ownerId === member.id;
}

export function memberCanClaim(member: GuildMember, session: TempVoiceSession) {
  return session.claimable && session.ownerId !== member.id;
}
