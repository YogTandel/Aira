import { icons } from '@/utils/icons';

export type LoggerChannelKey =
  | 'moderationChannelId'
  | 'messageDeleteChannelId'
  | 'messageEditChannelId'
  | 'voiceChannelId'
  | 'memberChannelId'
  | 'joinChannelId'
  | 'leaveChannelId'
  | 'serverChannelId';

export type LoggerEventType =
  | 'moderation'
  | 'message_delete'
  | 'message_edit'
  | 'voice'
  | 'member'
  | 'join'
  | 'leave'
  | 'server';

export type LoggerGuildSettings = {
  guildId: string;
  enabled: boolean;
  categoryId: string | null;
  moderationChannelId: string | null;
  messageDeleteChannelId: string | null;
  messageEditChannelId: string | null;
  voiceChannelId: string | null;
  memberChannelId: string | null;
  joinChannelId: string | null;
  leaveChannelId: string | null;
  serverChannelId: string | null;
};

export const LOGGER_CHANNEL_META: {
  key: LoggerChannelKey;
  event: LoggerEventType;
  label: string;
  channelName: string;
  icon: string;
}[] = [
  {
    key: 'moderationChannelId',
    event: 'moderation',
    label: 'Moderation Log',
    channelName: 'moderation-log',
    icon: icons.mod,
  },
  {
    key: 'messageDeleteChannelId',
    event: 'message_delete',
    label: 'Message Deletion Log',
    channelName: 'message-delete-log',
    icon: icons.trash,
  },
  {
    key: 'messageEditChannelId',
    event: 'message_edit',
    label: 'Message Editing Log',
    channelName: 'message-edit-log',
    icon: icons.clipboard,
  },
  {
    key: 'voiceChannelId',
    event: 'voice',
    label: 'Voice Activity Log',
    channelName: 'voice-log',
    icon: icons.voice,
  },
  {
    key: 'memberChannelId',
    event: 'member',
    label: 'Member Log',
    channelName: 'member-log',
    icon: icons.user,
  },
  {
    key: 'joinChannelId',
    event: 'join',
    label: 'User Join Log',
    channelName: 'join-log',
    icon: icons.tick,
  },
  {
    key: 'leaveChannelId',
    event: 'leave',
    label: 'User Leave Log',
    channelName: 'leave-log',
    icon: icons.cross,
  },
  {
    key: 'serverChannelId',
    event: 'server',
    label: 'Server Activity Log',
    channelName: 'server-log',
    icon: icons.server,
  },
];
