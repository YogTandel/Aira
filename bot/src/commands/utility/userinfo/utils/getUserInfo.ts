import { UserFlags } from 'discord.js';

const BADGE_LABELS: Partial<Record<keyof typeof UserFlags, string>> = {
  Staff: 'Discord Staff',
  Partner: 'Partnered Server Owner',
  Hypesquad: 'HypeSquad Events',
  BugHunterLevel1: 'Bug Hunter',
  BugHunterLevel2: 'Bug Hunter Gold',
  PremiumEarlySupporter: 'Early Supporter',
  VerifiedBot: 'Verified Bot',
  VerifiedDeveloper: 'Verified Developer',
  CertifiedModerator: 'Moderator Programs Alumni',
  BotHTTPInteractions: 'HTTP Interactions Bot',
  ActiveDeveloper: 'Active Developer',
  HypeSquadOnlineHouse1: 'HypeSquad Bravery',
  HypeSquadOnlineHouse2: 'HypeSquad Brilliance',
  HypeSquadOnlineHouse3: 'HypeSquad Balance',
};

const STATUS_LABELS: Record<string, string> = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  offline: 'Offline',
  invisible: 'Offline',
};

export type UserInfoData = {
  displayName: string;
  username: string;
  id: string;
  createdTimestamp: number;
  isBot: boolean;
  badges: string[];
  hasBanner: boolean;
  hasServerAvatar: boolean;
  hasServerBanner: boolean;
  member: {
    nickname: string | null;
    joinedTimestamp: number | null;
    boostingSince: number | null;
    timeoutUntil: number | null;
    pending: boolean;
    status: string;
    voiceChannelId: string | null;
    highestRole: string | null;
    roleCount: number;
    roles: string[];
  } | null;
};

function formatBadges(user: any) {
  const flags = user.flags?.toArray?.() ?? [];
  if (flags.length === 0) return ['None'];

  return flags.map((flag: keyof typeof UserFlags) => BADGE_LABELS[flag] ?? flag);
}

function getMemberRoles(member: any) {
  const roles = [...member.roles.cache.values()]
    .filter((role: any) => role.id !== member.guild.id)
    .sort((a: any, b: any) => b.position - a.position);

  return {
    highestRole: roles[0] ? `${roles[0]}` : null,
    roleCount: roles.length,
    roles: roles.slice(0, 10).map((role: any) => `${role}`),
  };
}

export async function getUserInfo(user: any, member: any | null): Promise<UserInfoData> {
  const roleData = member ? getMemberRoles(member) : null;

  return {
    displayName: user.globalName ?? user.username,
    username: user.username,
    id: user.id,
    createdTimestamp: user.createdTimestamp,
    isBot: Boolean(user.bot),
    badges: formatBadges(user),
    hasBanner: Boolean(user.banner),
    hasServerAvatar: Boolean(member?.avatar),
    hasServerBanner: Boolean(member?.banner),
    member: member
      ? {
          nickname: member.nickname,
          joinedTimestamp: member.joinedTimestamp,
          boostingSince: member.premiumSince,
          timeoutUntil: member.communicationDisabledUntil,
          pending: Boolean(member.pending),
          status: STATUS_LABELS[member.presence?.status ?? 'offline'] ?? 'Offline',
          voiceChannelId: member.voice?.channelId ?? null,
          highestRole: roleData?.highestRole ?? null,
          roleCount: roleData?.roleCount ?? 0,
          roles: roleData?.roles ?? [],
        }
      : null,
  };
}
