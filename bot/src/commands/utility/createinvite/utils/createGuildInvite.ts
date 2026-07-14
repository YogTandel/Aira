import {
  ChannelType,
  PermissionFlagsBits,
  type Guild,
  type GuildBasedChannel,
} from 'discord.js';

function canCreateInvite(channel: GuildBasedChannel, botId: string) {
  if (!('createInvite' in channel) || typeof (channel as any).createInvite !== 'function') {
    return false;
  }
  if (
    channel.type !== ChannelType.GuildText &&
    channel.type !== ChannelType.GuildAnnouncement &&
    channel.type !== ChannelType.GuildForum &&
    channel.type !== ChannelType.GuildVoice &&
    channel.type !== ChannelType.GuildStageVoice
  ) {
    return false;
  }

  const perms = channel.permissionsFor(botId);
  return Boolean(
    perms?.has(PermissionFlagsBits.ViewChannel) &&
      perms?.has(PermissionFlagsBits.CreateInstantInvite),
  );
}

function pickInviteChannel(guild: Guild) {
  const botId = guild.members.me?.id ?? guild.client.user?.id;
  if (!botId) return null;

  const preferredIds = [guild.systemChannelId, guild.rulesChannelId, guild.publicUpdatesChannelId]
    .filter(Boolean) as string[];

  for (const id of preferredIds) {
    const channel = guild.channels.cache.get(id);
    if (channel && canCreateInvite(channel, botId)) return channel;
  }

  const textish = guild.channels.cache
    .filter((ch) => canCreateInvite(ch, botId))
    .sort((a, b) => {
      const ap = 'rawPosition' in a ? Number(a.rawPosition) : 0;
      const bp = 'rawPosition' in b ? Number(b.rawPosition) : 0;
      return ap - bp;
    });

  return textish.first() ?? null;
}

export type GuildInviteResult =
  | { ok: true; url: string; code: string; channelName: string; channelId: string }
  | { ok: false; reason: string };

export async function createGuildInvite(guild: Guild): Promise<GuildInviteResult> {
  const channel = pickInviteChannel(guild);
  if (!channel || !('createInvite' in channel)) {
    return {
      ok: false,
      reason: 'No channel where the bot can create invites (needs View Channel + Create Invite).',
    };
  }

  try {
    const invite = await (channel as any).createInvite({
      maxAge: 0,
      maxUses: 0,
      unique: true,
      reason: 'Created via developer /createinvite',
    });

    return {
      ok: true,
      url: invite.url as string,
      code: invite.code as string,
      channelName: channel.name,
      channelId: channel.id,
    };
  } catch (err: any) {
    return {
      ok: false,
      reason: err?.message ? String(err.message).slice(0, 200) : 'Failed to create invite.',
    };
  }
}
