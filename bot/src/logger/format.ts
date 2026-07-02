type LogUser = {
  id: string;
  tag?: string;
  username?: string;
  globalName?: string | null;
  bot?: boolean;
};

export function fmtUser(user: LogUser) {
  const tag = user.tag ?? user.username ?? user.id;
  const display = user.globalName ?? user.username ?? tag;
  return `\`${display}\` (\`${tag}\`)`;
}

export function botTag(user?: { bot?: boolean } | null) {
  return user?.bot ? ' `(bot)`' : '';
}

export function fmtSubject(user: LogUser) {
  return `${fmtUser(user)}${botTag(user)}`;
}

export function fmtChannel(guild: any, channelOrId: string | { id: string; name?: string }) {
  const id = typeof channelOrId === 'string' ? channelOrId : channelOrId.id;
  const channel =
    typeof channelOrId === 'object' && channelOrId.name
      ? channelOrId
      : guild.channels.cache.get(id);
  return `#${channel?.name ?? id}`;
}

export function fmtRole(role: { name: string }) {
  return `\`@${role.name}\``;
}

export function fmtExecutor(executor?: LogUser | null) {
  return executor ? fmtUser(executor) : 'Unknown';
}

/** Strip mention syntax so logged message content cannot ping anyone. */
export function sanitizeLogContent(content: string) {
  return content
    .replace(/<@!?(\d+)>/g, '@user')
    .replace(/<@&(\d+)>/g, '@role')
    .replace(/<#(\d+)>/g, '#channel');
}
