export type GreetingKind = 'welcome' | 'farewell';

export type GreetingMessageType = 'simple' | 'container' | 'embed';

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

export type GreetingGuildSettings = {
  guildId: string;
  welcome: GreetingMessageConfig;
  farewell: GreetingMessageConfig;
};

export const GREETING_VARIABLES = [
  '{user}',
  '{mention}',
  '{user_name}',
  '{user_display}',
  '{user_id}',
  '{user_avatar}',
  '{server}',
  '{server_name}',
  '{server_id}',
  '{server_icon}',
  '{count}',
  '{member_count}',
  '{server_memberCount}',
  '{user_created:at}',
  '{joindate}',
] as const;
