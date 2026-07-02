export type PrivacyMode = 'public' | 'locked' | 'hidden';

export type TvFeatureKey =
  | 'name'
  | 'limit'
  | 'privacy'
  | 'waiting'
  | 'chat'
  | 'trust'
  | 'untrust'
  | 'invite'
  | 'kick'
  | 'region'
  | 'block'
  | 'unblock'
  | 'claim'
  | 'transfer'
  | 'delete'
  | 'info'
  | 'reset'
  | 'password'
  | 'bitrate';

export type TempVoiceFeatureFlags = Record<TvFeatureKey, boolean>;

export type TempVoiceGuildSettings = {
  guildId: string;
  creatorChannelId: string | null;
  categoryId: string | null;
  panelChannelId: string | null;
  nameTemplate: string;
  defaultLimit: number;
  defaultPrivacy: PrivacyMode;
  defaultBitrate: number;
  position: 'top' | 'bottom';
  interfaceEnabled: boolean;
  greetingText: string | null;
  featureFlags: TempVoiceFeatureFlags;
  logChannelId: string | null;
  accessRoleIds: string[];
  permissionSync: 'category' | 'creator' | 'none';
  ownerPermissions: string[];
  restoreSettings: boolean;
  censorNames: boolean;
  voiceRoleId: string | null;
};

export type TempVoiceSession = {
  channelId: string;
  guildId: string;
  ownerId: string;
  privacy: PrivacyMode;
  userLimit: number;
  region: string | null;
  bitrate: number | null;
  trustedUserIds: string[];
  blockedUserIds: string[];
  password: string | null;
  waitingRoomChannelId: string | null;
  threadId: string | null;
  interfaceMessageId: string | null;
  claimable: boolean;
  createdAt: string;
};
