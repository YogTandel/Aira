import type { LucideIcon } from 'lucide-react';
import {
  Headphones,
  Mic2,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';

export type BotCommand = {
  name: string;
  description: string;
  usage: string;
  permission?: string;
  howToUse?: string;
};

export type CommandCategory = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  commands: BotCommand[];
};

const music: BotCommand[] = [
  {
    name: 'play',
    description: 'Play a song, playlist, or search query from Spotify and supported sources.',
    usage: '/play <query>',
    howToUse: 'Type a song name, artist, Spotify link, or URL. Autocomplete suggests matches as you type.',
  },
  {
    name: 'pause',
    description: 'Pause the current track without clearing the queue.',
    usage: '/pause',
  },
  {
    name: 'resume',
    description: 'Resume playback when the player is paused.',
    usage: '/resume',
  },
  {
    name: 'skip',
    description: 'Skip the currently playing track and move to the next in queue.',
    usage: '/skip',
  },
  {
    name: 'stop',
    description: 'Stop playback and clear the music queue.',
    usage: '/stop',
  },
  {
    name: 'clearqueue',
    description: 'Remove all upcoming tracks from the queue without stopping the current song.',
    usage: '/clearqueue',
  },
  {
    name: 'queue',
    description: 'View the current music queue with track positions.',
    usage: '/queue',
  },
  {
    name: 'nowplaying',
    description: 'Show the currently playing track with progress and controls.',
    usage: '/nowplaying',
  },
  {
    name: 'volume',
    description: 'Set the playback volume from 0 to 100.',
    usage: '/volume <0-100>',
  },
  {
    name: 'loop',
    description: 'Toggle loop mode for the current track or entire queue.',
    usage: '/loop',
  },
  {
    name: 'autoplay',
    description: 'Enable or disable autoplay for related tracks when the queue ends.',
    usage: '/autoplay',
  },
  {
    name: 'join',
    description: 'Make the bot join your current voice channel.',
    usage: '/join',
  },
  {
    name: 'leave',
    description: 'Disconnect the bot from the voice channel.',
    usage: '/leave',
  },
  {
    name: 'filter',
    description: 'Apply audio filters like bass boost to the player.',
    usage: '/filter <filter>',
  },
  {
    name: '247',
    description: 'Toggle 24/7 mode to keep the bot in voice when idle.',
    usage: '/247',
  },
  {
    name: 'playlist',
    description: 'Manage saved playlists — save, load, and delete collections.',
    usage: '/playlist <action>',
  },
  {
    name: 'music',
    description: 'Open the interactive music panel with playback controls.',
    usage: '/music',
  },
];

const moderation: BotCommand[] = [
  {
    name: 'ban',
    description: 'Permanently ban a user from the server with an optional reason.',
    usage: '/ban <user> [reason]',
    permission: 'Ban Members',
    howToUse: 'Mention or select the user, add a reason if needed. The user receives a DM when possible.',
  },
  {
    name: 'unban',
    description: 'Remove a ban and allow a user to rejoin the server.',
    usage: '/unban <user_id>',
    permission: 'Ban Members',
    howToUse: 'Use the banned user\'s ID. Right-click their profile → Copy User ID if needed.',
  },
  {
    name: 'kick',
    description: 'Remove a member from the server without banning them.',
    usage: '/kick <user> [reason]',
    permission: 'Kick Members',
  },
  {
    name: 'timeout',
    description: 'Temporarily restrict a member from chatting and using voice.',
    usage: '/timeout <user> <duration> [reason]',
    permission: 'Moderate Members',
  },
  {
    name: 'untimeout',
    description: 'Remove an active timeout from a member.',
    usage: '/untimeout <user>',
    permission: 'Moderate Members',
  },
  {
    name: 'warn',
    description: 'Issue a formal warning stored in the moderation log.',
    usage: '/warn <user> [reason]',
    permission: 'Moderate Members',
  },
  {
    name: 'clear',
    description: 'Bulk-delete messages in the current channel.',
    usage: '/clear <amount>',
    permission: 'Manage Messages',
  },
  {
    name: 'purge',
    description: 'Advanced message purge with optional filters.',
    usage: '/purge <amount>',
    permission: 'Manage Messages',
  },
  {
    name: 'lock',
    description: 'Prevent members from sending messages in a channel.',
    usage: '/lock [channel]',
    permission: 'Manage Channels',
  },
  {
    name: 'unlock',
    description: 'Restore send permissions on a locked channel.',
    usage: '/unlock [channel]',
    permission: 'Manage Channels',
  },
  {
    name: 'hide',
    description: 'Hide a channel from everyone except staff.',
    usage: '/hide [channel]',
    permission: 'Manage Channels',
  },
  {
    name: 'unhide',
    description: 'Make a hidden channel visible again.',
    usage: '/unhide [channel]',
    permission: 'Manage Channels',
  },
  {
    name: 'mutetext',
    description: 'Remove a member\'s ability to send messages.',
    usage: '/mutetext <user>',
    permission: 'Moderate Members',
  },
  {
    name: 'unmutetext',
    description: 'Restore text permissions for a muted member.',
    usage: '/unmutetext <user>',
    permission: 'Moderate Members',
  },
  {
    name: 'mutevoice',
    description: 'Server-mute a member in voice channels.',
    usage: '/mutevoice <user>',
    permission: 'Moderate Members',
  },
  {
    name: 'unmutevoice',
    description: 'Remove server voice mute from a member.',
    usage: '/unmutevoice <user>',
    permission: 'Moderate Members',
  },
  {
    name: 'move',
    description: 'Move a member to another voice channel.',
    usage: '/move <user> <channel>',
    permission: 'Move Members',
  },
  {
    name: 'moveme',
    description: 'Move yourself to another voice channel.',
    usage: '/moveme <channel>',
  },
  {
    name: 'vckick',
    description: 'Disconnect a member from their voice channel.',
    usage: '/vckick <user>',
    permission: 'Move Members',
  },
  {
    name: 'nick',
    description: 'Change a member\'s nickname on the server.',
    usage: '/nick <user> <name>',
    permission: 'Manage Nicknames',
  },
  {
    name: 'role',
    description: 'Add or remove a role from a member.',
    usage: '/role <user> <role>',
    permission: 'Manage Roles',
  },
  {
    name: 'rolelist',
    description: 'List all roles in the server with member counts.',
    usage: '/rolelist',
  },
  {
    name: 'roleinfo',
    description: 'Show details about a specific role.',
    usage: '/roleinfo <role>',
  },
  {
    name: 'temprole',
    description: 'Assign a role that automatically expires after a duration.',
    usage: '/temprole <user> <role> <duration>',
    permission: 'Manage Roles',
  },
  {
    name: 'prison',
    description: 'Send a member to the configured jail role and channel.',
    usage: '/prison <user> [reason]',
    permission: 'Moderate Members',
  },
  {
    name: 'nuke',
    description: 'Clone and replace a channel to wipe all messages instantly.',
    usage: '/nuke',
    permission: 'Manage Channels',
  },
  {
    name: 'snipe',
    description: 'Retrieve the last deleted message in the channel.',
    usage: '/snipe',
  },
  {
    name: 'steal',
    description: 'Add an emoji or sticker from another server to yours.',
    usage: '/steal <emoji>',
    permission: 'Manage Expressions',
  },
  {
    name: 'prefix',
    description: 'View or change the server command prefix.',
    usage: '/prefix [new_prefix]',
    permission: 'Manage Guild',
  },
  {
    name: 'moderation',
    description: 'Open the moderation help panel with subcommand references.',
    usage: '/moderation',
  },
];

const security: BotCommand[] = [
  {
    name: 'antinuke',
    description: 'Configure anti-nuke protection against mass bans, kicks, and channel deletes.',
    usage: '/antinuke <setting>',
    permission: 'Administrator',
    howToUse: 'Enable modules for ban, kick, role, and channel events. Set thresholds and punishment actions.',
  },
  {
    name: 'extraowner',
    description: 'Grant trusted users extra owner-level antinuke bypass or access.',
    usage: '/extraowner <user>',
    permission: 'Administrator',
  },
  {
    name: 'jail',
    description: 'Configure the jail system with roles and channels.',
    usage: '/jail <setup>',
    permission: 'Administrator',
  },
  {
    name: 'whitelist',
    description: 'Whitelist users or roles from antinuke and security actions.',
    usage: '/whitelist <user|role>',
    permission: 'Administrator',
  },
];

export const COMMAND_CATEGORIES: CommandCategory[] = [
  {
    id: 'music',
    label: 'Music',
    description: 'Playback, queues, filters, and the live music panel.',
    icon: Headphones,
    commands: music,
  },
  {
    id: 'moderation',
    label: 'Moderation',
    description: 'Keep your server safe and organized.',
    icon: Shield,
    commands: moderation,
  },
  {
    id: 'security',
    label: 'Security',
    description: 'Antinuke, jail, and server protection tools.',
    icon: ShieldAlert,
    commands: security,
  },
  {
    id: 'automod',
    label: 'AutoMod',
    description: 'Automated message filtering and rule enforcement.',
    icon: ShieldAlert,
    commands: [
      {
        name: 'automod',
        description: 'Configure word filters, spam protection, and auto-moderation rules.',
        usage: '/automod <setting>',
        permission: 'Manage Guild',
        howToUse: 'Run the setup flow to add blocked words, links, mentions, and punishment actions.',
      },
    ],
  },
  {
    id: 'utility',
    label: 'Utility',
    description: 'Everyday server tools and information commands.',
    icon: Wrench,
    commands: [
      { name: 'help', description: 'Open the interactive help menu with all categories.', usage: '/help' },
      { name: 'ping', description: 'Check bot latency and API response time.', usage: '/ping' },
      { name: 'stats', description: 'View bot uptime, server count, and resource usage.', usage: '/stats' },
      { name: 'afk', description: 'Set an AFK status that replies when others mention you.', usage: '/afk [message]' },
      { name: 'avatar', description: 'Display a user\'s avatar in full resolution.', usage: '/avatar [user]' },
      { name: 'banner', description: 'Show a user\'s profile banner.', usage: '/banner [user]' },
      { name: 'invite', description: 'Get the bot invite link with recommended permissions.', usage: '/invite' },
      { name: 'membercount', description: 'Show total, human, and bot member counts.', usage: '/membercount' },
      { name: 'serverinfo', description: 'Display server stats, owner, boosts, and creation date.', usage: '/serverinfo' },
      { name: 'userinfo', description: 'Show account details, roles, and join dates.', usage: '/userinfo [user]' },
      { name: 'serveravatar', description: 'View the server\'s icon at full size.', usage: '/serveravatar' },
      { name: 'serverbanner', description: 'View the server\'s banner image.', usage: '/serverbanner' },
      { name: 'system', description: 'Show system and runtime information.', usage: '/system' },
    ],
  },
  {
    id: 'temp_voice',
    label: 'Temp Voice',
    description: 'Join-to-create voice channels with owner controls.',
    icon: Mic2,
    commands: [
      {
        name: 'tempvoice',
        description: 'Set up temp voice hubs, panels, and channel templates.',
        usage: '/tempvoice <setup>',
        permission: 'Manage Channels',
        howToUse: 'Configure a join-to-create hub channel. Members get their own voice room with control buttons.',
      },
    ],
  },
  {
    id: 'logger',
    label: 'Logger',
    description: 'Audit logging for server events.',
    icon: ScrollText,
    commands: [
      {
        name: 'logsetup',
        description: 'Configure log channels for moderation, messages, voice, and more.',
        usage: '/logsetup',
        permission: 'Manage Guild',
      },
    ],
  },
  {
    id: 'customize',
    label: 'Customize',
    description: 'Personalize how Aira looks in your server.',
    icon: Sparkles,
    commands: [
      {
        name: 'customize',
        description: 'Change bot nickname, avatar, banner, and theme per server.',
        usage: '/customize',
        permission: 'Manage Guild',
      },
    ],
  },
  {
    id: 'np',
    label: 'No Prefix',
    description: 'Commands that work without a prefix.',
    icon: Terminal,
    commands: [
      { name: 'np', description: 'Manage no-prefix access for trusted users.', usage: '/np <user>' },
      { name: 'npstats', description: 'View no-prefix usage statistics.', usage: '/npstats' },
    ],
  },
];

export const TOTAL_COMMANDS = COMMAND_CATEGORIES.reduce(
  (sum, cat) => sum + cat.commands.length,
  0,
);

export const POPULAR_TAGS = [
  'play',
  'ban',
  'skip',
  'queue',
  'automod',
  'antinuke',
  'tempvoice',
  'help',
  'warn',
  'volume',
  'filter',
  'logsetup',
] as const;
