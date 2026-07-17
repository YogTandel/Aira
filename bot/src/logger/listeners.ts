import { AuditLogEvent, ChannelType, type GuildAuditLogsEntry } from 'discord.js';

import { sendGuildLog } from '@/logger/dispatch';
import { fmtChannel, fmtExecutor, fmtRole, fmtSubject, sanitizeLogContent } from '@/logger/format';
import { fetchAuditLogEntry } from '@/logger/utils/auditLog';
import { wasModerationLogged, tryClaimModerationLog } from '@/logger/moderation';

export async function handleLoggerMessageDelete(message: any) {
  try {
    if (!message.guild) return;
    if (message.author?.bot) return;

    let msg = message;
    if (msg.partial) {
      msg = await msg.fetch().catch(() => null);
      if (!msg) return;
    }

    if (!msg.author) return;
    const content = msg.content?.trim();
    const hasAttachments = msg.attachments?.size > 0;
    if (!content && !hasAttachments) return;

    const lines = [
      `**User:** ${fmtSubject(msg.author)}`,
      `**Channel:** ${fmtChannel(msg.guild, msg.channel)}`,
      content
        ? `**Content:** ${sanitizeLogContent(content).slice(0, 900)}`
        : `**Content:** *(attachment only)*`,
    ];

    if (hasAttachments) {
      const urls = msg.attachments.map((a: any) => a.url).slice(0, 3);
      lines.push(`**Attachments:** ${urls.join(', ')}`);
    }

    await sendGuildLog(msg.guild, 'message_delete', 'Message Deleted', lines);
  } catch {
    // ignore
  }
}

export async function handleLoggerMessageUpdate(oldMessage: any, newMessage: any) {
  try {
    if (!newMessage.guild || !newMessage.author) return;
    if (newMessage.author.bot) return;
    const before = oldMessage.content ?? '';
    const after = newMessage.content ?? '';
    if (!before || before === after) return;

    await sendGuildLog(newMessage.guild, 'message_edit', 'Message Edited', [
      `**User:** ${fmtSubject(newMessage.author)}`,
      `**Channel:** ${fmtChannel(newMessage.guild, newMessage.channel)}`,
      `**Before:** ${sanitizeLogContent(before).slice(0, 400)}`,
      `**After:** ${sanitizeLogContent(after).slice(0, 400)}`,
      `[Jump to message](https://discord.com/channels/${newMessage.guild.id}/${newMessage.channel.id}/${newMessage.id})`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerVoiceState(oldState: any, newState: any) {
  try {
    if (!newState.guild || !newState.member?.user) return;

    const member = newState.member;
    const userLine = fmtSubject(member.user);

    if (!oldState.channelId && newState.channelId) {
      await sendGuildLog(newState.guild, 'voice', 'Voice Joined', [
        `**User:** ${userLine}`,
        `**Channel:** ${fmtChannel(newState.guild, newState.channelId)}`,
      ]);
      return;
    }

    if (oldState.channelId && !newState.channelId) {
      await sendGuildLog(newState.guild, 'voice', 'Voice Left', [
        `**User:** ${userLine}`,
        `**Channel:** ${fmtChannel(newState.guild, oldState.channelId)}`,
      ]);
      return;
    }

    if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
      await sendGuildLog(newState.guild, 'voice', 'Voice Moved', [
        `**User:** ${userLine}`,
        `**From:** ${fmtChannel(newState.guild, oldState.channelId)}`,
        `**To:** ${fmtChannel(newState.guild, newState.channelId)}`,
      ]);
    }
  } catch {
    // ignore
  }
}

export async function handleLoggerMemberAdd(member: any) {
  try {
    if (!member.guild) return;
    await sendGuildLog(member.guild, 'join', member.user.bot ? 'Bot Joined' : 'Member Joined', [
      `**User:** ${fmtSubject(member.user)}`,
      `**Account created:** <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
      `**Member count:** ${member.guild.memberCount}`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerMemberRemove(member: any) {
  try {
    if (!member.guild) return;
    if (wasModerationLogged(member.guild.id, 'kick', member.id)) return;

    const { executor } = await fetchAuditLogEntry(
      member.guild,
      AuditLogEvent.MemberKick,
      member.id,
    );
    if (executor) return;

    await sendGuildLog(member.guild, 'leave', member.user.bot ? 'Bot Left' : 'Member Left', [
      `**User:** ${fmtSubject(member.user)}`,
      `**Member count:** ${member.guild.memberCount}`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerBanAdd(ban: any) {
  try {
    if (!tryClaimModerationLog(ban.guild.id, 'ban', ban.user.id)) return;

    const guild = ban.guild;
    const logs = await guild
      .fetchAuditLogs({ limit: 5, type: AuditLogEvent.MemberBanAdd })
      .catch(() => null);
    const entry = logs?.entries.find(
      (e: GuildAuditLogsEntry) =>
        e.targetId === ban.user.id && Date.now() - e.createdTimestamp < 15_000,
    );

    await sendGuildLog(guild, 'moderation', 'Member Banned', [
      `**User:** ${fmtSubject(ban.user)}`,
      `**Moderator:** ${fmtExecutor(entry?.executor)}`,
      `**Reason:** ${entry?.reason || ban.reason || 'No reason provided'}`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerBanRemove(ban: any) {
  try {
    if (!tryClaimModerationLog(ban.guild.id, 'unban', ban.user.id)) return;

    const guild = ban.guild;
    const logs = await guild
      .fetchAuditLogs({ limit: 5, type: AuditLogEvent.MemberBanRemove })
      .catch(() => null);
    const entry = logs?.entries.find(
      (e: GuildAuditLogsEntry) =>
        e.targetId === ban.user.id && Date.now() - e.createdTimestamp < 15_000,
    );

    await sendGuildLog(guild, 'moderation', 'Member Unbanned', [
      `**User:** ${fmtSubject(ban.user)}`,
      `**Moderator:** ${fmtExecutor(entry?.executor)}`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerMemberUpdate(oldMember: any, newMember: any) {
  try {
    if (!newMember.guild) return;

    const oldNick = oldMember.nickname ?? oldMember.user.username;
    const newNick = newMember.nickname ?? newMember.user.username;
    const nicknameChanged = oldNick !== newNick;

    const added = newMember.roles.cache.filter(
      (r: any) => !oldMember.roles.cache.has(r.id) && r.id !== newMember.guild.id,
    );
    const removed = oldMember.roles.cache.filter(
      (r: any) => !newMember.roles.cache.has(r.id) && r.id !== newMember.guild.id,
    );
    const rolesChanged = added.size > 0 || removed.size > 0;

    let executorLine = '';
    if (nicknameChanged) {
      const { executor } = await fetchAuditLogEntry(
        newMember.guild,
        AuditLogEvent.MemberUpdate,
        newMember.id,
      );
      if (executor) executorLine = `**Changed by:** ${fmtExecutor(executor)}`;
    } else if (rolesChanged) {
      const { executor } = await fetchAuditLogEntry(
        newMember.guild,
        AuditLogEvent.MemberRoleUpdate,
        newMember.id,
      );
      if (executor) executorLine = `**Changed by:** ${fmtExecutor(executor)}`;
    }

    if (nicknameChanged) {
      await sendGuildLog(newMember.guild, 'member', 'Nickname Changed', [
        `**User:** ${fmtSubject(newMember.user)}`,
        ...(executorLine ? [executorLine] : []),
        `**Before:** ${oldNick}`,
        `**After:** ${newNick}`,
      ]);
    }

    if (added.size > 0) {
      await sendGuildLog(newMember.guild, 'member', 'Roles Added', [
        `**User:** ${fmtSubject(newMember.user)}`,
        ...(executorLine ? [executorLine] : []),
        `**Roles:** ${added.map((r: any) => fmtRole(r)).join(', ')}`,
      ]);
    }

    if (removed.size > 0) {
      await sendGuildLog(newMember.guild, 'member', 'Roles Removed', [
        `**User:** ${fmtSubject(newMember.user)}`,
        ...(executorLine ? [executorLine] : []),
        `**Roles:** ${removed.map((r: any) => fmtRole(r)).join(', ')}`,
      ]);
    }
  } catch {
    // ignore
  }
}

export async function handleLoggerMessageDeleteBulk(messages: any, channel: any) {
  try {
    if (!channel?.guild) return;

    const messageArray = [...messages.values()].sort(
      (a: any, b: any) => a.createdTimestamp - b.createdTimestamp,
    );
    if (!messageArray.length) return;

    const { executor } = await fetchAuditLogEntry(
      channel.guild,
      AuditLogEvent.MessageBulkDelete,
      undefined,
      5_000,
    );

    const lines = [
      `**Channel:** ${fmtChannel(channel.guild, channel)}`,
      `**Messages deleted:** ${messageArray.length}`,
    ];

    if (executor) lines.push(`**Deleted by:** ${fmtExecutor(executor)}`);

    const preview = messageArray
      .slice(0, 5)
      .map((msg: any) => {
        const author = msg.author?.username ?? 'Unknown';
        const content = msg.content ? sanitizeLogContent(msg.content).slice(0, 120) : '[No text]';
        return `**${author}:** ${content}`;
      })
      .join('\n');

    if (preview) lines.push(`**Preview:**\n${preview}`);

    await sendGuildLog(channel.guild, 'message_delete', 'Bulk Messages Deleted', lines);
  } catch {
    // ignore
  }
}

export async function handleLoggerChannelCreate(channel: any) {
  try {
    if (!channel.guild || channel.type === ChannelType.GuildCategory) return;
    const logs = await channel.guild.fetchAuditLogs({ limit: 1, type: AuditLogEvent.ChannelCreate }).catch(
      () => null,
    );
    const entry = logs?.entries.first();
    await sendGuildLog(channel.guild, 'server', 'Channel Created', [
      `**Channel:** ${fmtChannel(channel.guild, channel)} (\`${channel.name}\`)`,
      `**By:** ${fmtExecutor(entry?.executor)}`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerChannelDelete(channel: any) {
  try {
    if (!channel.guild) return;
    const logs = await channel.guild.fetchAuditLogs({ limit: 1, type: AuditLogEvent.ChannelDelete }).catch(
      () => null,
    );
    const entry = logs?.entries.first();
    await sendGuildLog(channel.guild, 'server', 'Channel Deleted', [
      `**Channel:** \`${channel.name}\` (${channel.id})`,
      `**By:** ${fmtExecutor(entry?.executor)}`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerRoleCreate(role: any) {
  try {
    const logs = await role.guild.fetchAuditLogs({ limit: 1, type: AuditLogEvent.RoleCreate }).catch(
      () => null,
    );
    const entry = logs?.entries.first();
    await sendGuildLog(role.guild, 'server', 'Role Created', [
      `**Role:** ${fmtRole(role)} (\`${role.name}\`)`,
      `**By:** ${fmtExecutor(entry?.executor)}`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerRoleDelete(role: any) {
  try {
    const logs = await role.guild.fetchAuditLogs({ limit: 1, type: AuditLogEvent.RoleDelete }).catch(
      () => null,
    );
    const entry = logs?.entries.first();
    await sendGuildLog(role.guild, 'server', 'Role Deleted', [
      `**Role:** \`${role.name}\` (${role.id})`,
      `**By:** ${fmtExecutor(entry?.executor)}`,
    ]);
  } catch {
    // ignore
  }
}

export async function handleLoggerRoleUpdate(oldRole: any, newRole: any) {
  try {
    if (oldRole.name === newRole.name && oldRole.color === newRole.color) return;
    const logs = await newRole.guild.fetchAuditLogs({ limit: 1, type: AuditLogEvent.RoleUpdate }).catch(
      () => null,
    );
    const entry = logs?.entries.first();
    await sendGuildLog(newRole.guild, 'server', 'Role Updated', [
      `**Role:** ${fmtRole(newRole)}`,
      oldRole.name !== newRole.name ? `**Name:** \`${oldRole.name}\` → \`${newRole.name}\`` : '',
      oldRole.color !== newRole.color ? `**Color changed**` : '',
      `**By:** ${fmtExecutor(entry?.executor)}`,
    ].filter(Boolean));
  } catch {
    // ignore
  }
}

export async function handleLoggerGuildUpdate(oldGuild: any, newGuild: any) {
  try {
    const changes: string[] = [];
    if (oldGuild.name !== newGuild.name) {
      changes.push(`**Name:** \`${oldGuild.name}\` → \`${newGuild.name}\``);
    }
    if (oldGuild.icon !== newGuild.icon) changes.push('**Server icon updated**');
    if (oldGuild.banner !== newGuild.banner) changes.push('**Server banner updated**');
    if (!changes.length) return;

    const logs = await newGuild.fetchAuditLogs({ limit: 1, type: AuditLogEvent.GuildUpdate }).catch(
      () => null,
    );
    const entry = logs?.entries.first();

    await sendGuildLog(newGuild, 'server', 'Server Updated', [
      ...changes,
      `**By:** ${fmtExecutor(entry?.executor)}`,
    ]);
  } catch {
    // ignore
  }
}
