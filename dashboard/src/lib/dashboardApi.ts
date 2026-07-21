import { SITE } from '@/lib/site';

const TOKEN_KEY = 'aira_dashboard_token';

export type DashboardUser = {
  id: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  avatarUrl: string;
};

export type DashboardGuild = {
  id: string;
  name: string;
  icon: string | null;
  iconUrl: string | null;
  owner: boolean;
  permissions: string;
  botPresent: boolean;
};

export type DashboardRole = {
  id: string;
  name: string;
  color: number;
  position: number;
  hoist: boolean;
};

export type DashboardChannel = {
  id: string;
  name: string;
  type: number;
  typeLabel?: string;
  parentId: string | null;
  position: number;
  isCategory?: boolean;
};

export type LoggerChannelKey =
  | 'moderationChannelId'
  | 'messageDeleteChannelId'
  | 'messageEditChannelId'
  | 'voiceChannelId'
  | 'memberChannelId'
  | 'joinChannelId'
  | 'leaveChannelId'
  | 'serverChannelId';

export type GreetingMessageType = 'simple' | 'container' | 'embed';

export type MemberCounterType =
  | 'members'
  | 'humans'
  | 'bots'
  | 'boosts'
  | 'online'
  | 'channels'
  | 'roles';

export type InviteLeaderboardEntry = {
  userId: string;
  regular: number;
  bonus: number;
  leaves: number;
  total: number;
};

export type GiveawaySummary = {
  messageId: string;
  channelId: string;
  prize: string;
  hostedBy: string;
  winnerCount: number;
  entryCount: number;
  expiresAt: string;
  requirementType: string;
  requirementValue: string | null;
};

export type EndedGiveawaySummary = {
  messageId: string;
  channelId: string;
  prize: string;
  winnerCount: number;
  winners: string[];
};

export type ReactionRolePanel = {
  messageId: string;
  type: string;
  roles: { roleId: string; emojiKey: string; emojiName: string | null }[];
};

export type RoleSelectPanel = {
  messageId: string;
  placeholder: string | null;
  options: { roleId: string; label: string; description: string | null; emoji: string | null }[];
};

export type CounterEntry = {
  id: string;
  channelId: string;
  template: string;
  counterType: MemberCounterType;
};

export type GreetingMessageConfig = {
  enabled: boolean;
  channelId: string | null;
  type: GreetingMessageType;
  content: string | null;
  autoDelete: number;
  title: string | null;
  description: string | null;
  color: string | null;
  thumbnail: string | null;
  image: string | null;
  footer: string | null;
};

export type GuildSettingsPayload = {
  guild: {
    id: string;
    name: string;
    iconUrl: string | null;
    memberCount: number;
  };
  settings: {
    prefix: string;
    defaultPrefix: string;
    prefixConfigured: boolean;
    antinuke: {
      enabled: boolean;
      logChannelId: string | null;
    };
    automod: {
      ruleCount: number;
      enabledRules: number;
      logChannelId: string | null;
    };
    logger: {
      enabled: boolean;
      categoryId: string | null;
      channels: Partial<Record<LoggerChannelKey, string | null>>;
    };
    greeting: {
      welcome: GreetingMessageConfig;
      farewell: GreetingMessageConfig;
    };
  };
  channels: Array<{
    id: string;
    name: string;
    type: number;
    parentId: string | null;
  }>;
  autorole: {
    roleIds: string[];
  };
  invites: {
    topInviters: InviteLeaderboardEntry[];
    guildTotal: number;
  };
  giveaways: {
    active: GiveawaySummary[];
    ended: EndedGiveawaySummary[];
  };
  suggestions: {
    channelId: string | null;
    enabled: boolean;
  };
  counters: CounterEntry[];
  roles: {
    reactionPanels: ReactionRolePanel[];
    selectPanels: RoleSelectPanel[];
  };
  meta: {
    loggerLabels: Array<{
      key: LoggerChannelKey;
      label: string;
      channelName: string;
    }>;
  };
};

export type GuildSettingsSaveBody = {
  prefix?: string;
  antinuke?: {
    enabled?: boolean;
    logChannelId?: string | null;
  };
  logger?: {
    enabled?: boolean;
    categoryId?: string | null;
    channels?: Partial<Record<LoggerChannelKey, string | null>>;
  };
  greeting?: {
    welcome?: Partial<GreetingMessageConfig>;
    farewell?: Partial<GreetingMessageConfig>;
  };
  autorole?: {
    roleIds?: string[];
  };
  suggestions?: {
    channelId?: string | null;
    enabled?: boolean;
  };
  counters?: {
    upsert?: Array<{ channelId: string; template: string; counterType: MemberCounterType }>;
    remove?: string[];
  };
};

export function getApiBase() {
  return SITE.apiBaseUrl;
}

export function getSessionToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setSessionToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearSessionToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function discordLoginUrl() {
  const base = getApiBase();
  if (!base) return '#';
  const returnTo = encodeURIComponent(SITE.url);
  return `${base}/auth/discord?return_to=${returnTo}`;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const base = getApiBase();
  if (!base) {
    return { ok: false, status: 0, error: 'API base URL is not configured (VITE_API_BASE_URL).' };
  }

  const token = getSessionToken();
  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');
  headers.set('ngrok-skip-browser-warning', 'true');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  try {
    const res = await fetch(`${base}${path}`, { ...init, headers });
    const text = await res.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = { error: text };
    }

    if (!res.ok) {
      const err =
        body && typeof body === 'object' && 'error' in body
          ? String((body as { error: unknown }).error)
          : `Request failed (${res.status})`;
      if (res.status === 401) clearSessionToken();
      return { ok: false, status: res.status, error: err };
    }

    return { ok: true, data: body as T };
  } catch (err) {
    const message =
      err instanceof TypeError
        ? 'Could not reach the dashboard API. Check that ngrok/VPS webhooks are online.'
        : err instanceof Error
          ? err.message
          : 'Could not reach the dashboard API.';
    return { ok: false, status: 0, error: message };
  }
}

/** Prefer API `typeLabel`; fall back for older responses / unknown types. */
export function channelTypeLabel(channel: Pick<DashboardChannel, 'type' | 'typeLabel'>) {
  if (channel.typeLabel) return channel.typeLabel;
  return `Type ${channel.type}`;
}

export async function fetchGuildSettings(guildId: string) {
  return apiFetch<GuildSettingsPayload>(`/api/guilds/${guildId}`);
}

export async function fetchGuildRoles(guildId: string) {
  return apiFetch<{ roles: DashboardRole[] }>(`/api/guilds/${guildId}/roles`);
}

export async function saveGuildSettings(guildId: string, body: GuildSettingsSaveBody) {
  return apiFetch<GuildSettingsPayload & { ok?: boolean }>(`/api/guilds/${guildId}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
