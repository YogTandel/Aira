type LogUser = {
  id: string;
  tag?: string | null;
  username?: string | null;
  globalName?: string | null;
  bot?: boolean;
};

function normalizeLogUser(user: LogUser) {
  return {
    id: user.id,
    tag: user.tag ?? undefined,
    username: user.username ?? undefined,
    globalName: user.globalName,
    bot: user.bot,
  };
}

export function fmtUser(user: LogUser) {
  const normalized = normalizeLogUser(user);
  const tag = normalized.tag ?? normalized.username ?? normalized.id;
  const display = normalized.globalName ?? normalized.username ?? tag;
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
