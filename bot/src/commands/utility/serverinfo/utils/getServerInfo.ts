import { ChannelType } from 'discord.js';

const VERIFICATION_LABELS: Record<number, string> = {
  0: 'None',
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Very High',
};

const EXPLICIT_FILTER_LABELS: Record<number, string> = {
  0: 'Disabled',
  1: 'Members Without Roles',
  2: 'All Members',
};

const MFA_LABELS: Record<number, string> = {
  0: 'Disabled',
  1: 'Enabled',
};

const FEATURE_LABELS: Record<string, string> = {
  ANIMATED_BANNER: 'Animated Banner',
  ANIMATED_ICON: 'Animated Icon',
  APPLICATION_COMMAND_PERMISSIONS_V2: 'App Command Permissions',
  AUTO_MODERATION: 'Auto Moderation',
  BANNER: 'Banner',
  COMMUNITY: 'Community',
  CREATOR_MONETIZABLE: 'Creator Monetizable',
  CREATOR_STORE_PAGE: 'Creator Store',
  DEVELOPER_SUPPORT_SERVER: 'Developer Support',
  DISCOVERABLE: 'Discoverable',
  FEATURABLE: 'Featurable',
  INVITE_SPLASH: 'Invite Splash',
  MEMBER_VERIFICATION_GATE_ENABLED: 'Member Screening',
  MORE_EMOJI: 'More Emoji',
  NEWS: 'News Channels',
  PARTNERED: 'Partnered',
  PREVIEW_ENABLED: 'Preview Enabled',
  ROLE_ICONS: 'Role Icons',
  ROLE_SUBSCRIPTIONS_ENABLED: 'Role Subscriptions',
  TIERLESS_BOOSTING: 'Tierless Boosting',
  VANITY_URL: 'Vanity URL',
  VERIFIED: 'Verified',
  VIP_REGIONS: 'VIP Regions',
  WELCOME_SCREEN_ENABLED: 'Welcome Screen',
};

export type ServerInfoData = {
  name: string;
  id: string;
  description: string | null;
  ownerId: string;
  ownerTag: string;
  createdTimestamp: number;
  memberCount: number;
  onlineCount: number | null;
  boostTier: number;
  boostCount: number;
  verificationLevel: string;
  explicitFilter: string;
  mfaLevel: string;
  textChannels: number;
  voiceChannels: number;
  categories: number;
  stageChannels: number;
  forumChannels: number;
  roleCount: number;
  emojiCount: number;
  stickerCount: number;
  vanityURL: string | null;
  hasIcon: boolean;
  hasBanner: boolean;
  features: string[];
};

function countChannels(guild: any) {
  let text = 0;
  let voice = 0;
  let categories = 0;
  let stage = 0;
  let forum = 0;

  for (const channel of guild.channels.cache.values()) {
    switch (channel.type) {
      case ChannelType.GuildText:
      case ChannelType.GuildAnnouncement:
        text++;
        break;
      case ChannelType.GuildVoice:
        voice++;
        break;
      case ChannelType.GuildCategory:
        categories++;
        break;
      case ChannelType.GuildStageVoice:
        stage++;
        break;
      case ChannelType.GuildForum:
      case ChannelType.GuildMedia:
        forum++;
        break;
      default:
        break;
    }
  }

  return { text, voice, categories, stage, forum };
}

export async function getServerInfo(guild: any): Promise<ServerInfoData> {
  const fresh = await guild.fetch();
  const owner = await fresh.fetchOwner().catch(() => null);
  const channels = countChannels(guild);

  const features = (fresh.features ?? [])
    .map((f: string) => FEATURE_LABELS[f] ?? f.replaceAll('_', ' '))
    .sort((a: string, b: string) => a.localeCompare(b));

  return {
    name: fresh.name,
    id: fresh.id,
    description: fresh.description,
    ownerId: fresh.ownerId,
    ownerTag: owner?.user?.globalName ?? owner?.user?.username ?? 'Unknown',
    createdTimestamp: fresh.createdTimestamp,
    memberCount: fresh.memberCount ?? guild.memberCount ?? 0,
    onlineCount:
      typeof fresh.approximatePresenceCount === 'number'
        ? fresh.approximatePresenceCount
        : null,
    boostTier: fresh.premiumTier ?? 0,
    boostCount: fresh.premiumSubscriptionCount ?? 0,
    verificationLevel: VERIFICATION_LABELS[fresh.verificationLevel] ?? 'Unknown',
    explicitFilter: EXPLICIT_FILTER_LABELS[fresh.explicitContentFilter] ?? 'Unknown',
    mfaLevel: MFA_LABELS[fresh.mfaLevel] ?? 'Unknown',
    textChannels: channels.text,
    voiceChannels: channels.voice,
    categories: channels.categories,
    stageChannels: channels.stage,
    forumChannels: channels.forum,
    roleCount: guild.roles.cache.size - 1,
    emojiCount: guild.emojis.cache.size,
    stickerCount: guild.stickers.cache.size,
    vanityURL: fresh.vanityURLCode ? `discord.gg/${fresh.vanityURLCode}` : null,
    hasIcon: Boolean(fresh.icon),
    hasBanner: Boolean(fresh.banner),
    features,
  };
}
