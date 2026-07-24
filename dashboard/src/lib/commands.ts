import type { LucideIcon } from 'lucide-react';
import {
  CircleDollarSign,
  Gamepad2,
  Gift,
  Headphones,
  Laugh,
  MessageSquareHeart,
  Mic2,
  PartyPopper,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  Ticket,
  Trophy,
  UserRound,
  Users,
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
    description: 'Music settings, panel setup, fleet tools, and Last.fm.',
    usage: '/music <theme|setup|lastfm|…>',
    howToUse: 'Use `/music lastfm login` to connect Last.fm, or `/music setup` for the music panel.',
  },
  {
    name: 'spotify',
    description: 'Link Spotify and play your playlists, liked songs, and recent tracks.',
    usage: '/spotify <link|liked|playlists|…>',
  },
  {
    name: 'lastfm',
    description: 'Connect Last.fm and scrobble tracks you listen to through Aira.',
    usage: '/music lastfm <login|config|me> · prefix: lastfm / fm',
    howToUse: 'Slash lives under `/music lastfm`. Prefix aliases: `lastfm` and `fm`.',
  },
  {
    name: 'lyrics',
    description: 'Show synced or plain lyrics for the current track.',
    usage: '/lyrics',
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
    description: "Remove a member's ability to send messages.",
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
    description: "Change a member's nickname on the server.",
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
  {
    name: 'security',
    description: 'Security hub for scam filters, honeypot traps, and curfew.',
    usage: '/security <scam|honeypot|curfew>',
    permission: 'Administrator',
    howToUse: 'Use `/security scam`, `/security honeypot`, or `/security curfew`. Prefix aliases still work: `scam`, `honeypot`, `curfew`.',
  },
  {
    name: 'scam',
    description: 'Detect and punish scam / phishing messages.',
    usage: '/security scam · prefix: scam',
    permission: 'Administrator',
  },
  {
    name: 'honeypot',
    description: 'Create a trap channel that auto-punishes anyone who posts in it.',
    usage: '/security honeypot · prefix: honeypot',
    permission: 'Administrator',
  },
  {
    name: 'curfew',
    description: 'Temporarily remove Administrator from roles during a nightly window.',
    usage: '/security curfew · prefix: curfew',
    permission: 'Administrator',
  },
];

export const COMMAND_CATEGORIES: CommandCategory[] = [
  {
    id: 'music',
    label: 'Music',
    description: 'Playback, queues, filters, Spotify, and Last.fm.',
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
    description: 'Antinuke, jail, scam filters, honeypot, and curfew.',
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
    description: 'Everyday server tools, invites, counters, and reminders.',
    icon: Wrench,
    commands: [
      { name: 'help', description: 'Open the interactive help menu with all categories.', usage: '/help' },
      { name: 'ping', description: 'Check bot latency and API response time.', usage: '/ping' },
      { name: 'stats', description: 'View bot uptime, server count, and resource usage.', usage: '/stats' },
      { name: 'afk', description: 'Set an AFK status that replies when others mention you.', usage: '/afk [message]' },
      {
        name: 'schedule',
        description: 'Create reminders — Aira DMs you when it is time.',
        usage: '/schedule · prefix: remind / reminder',
        howToUse: 'Open the menu to create, list, or delete reminders. Duration examples: `30m`, `2h`, `1d2h`.',
      },
      { name: 'avatar', description: "Display a user's avatar in full resolution.", usage: '/avatar [user]' },
      { name: 'banner', description: "Show a user's profile banner.", usage: '/banner [user]' },
      { name: 'invite', description: 'Get the bot invite link with recommended permissions.', usage: '/invite' },
      {
        name: 'invites',
        description: 'Track invites and show an invite leaderboard.',
        usage: '/invites',
        permission: 'Manage Guild',
      },
      {
        name: 'counter',
        description: 'Create member / boost / channel counters that auto-update.',
        usage: '/counter',
        permission: 'Manage Channels',
      },
      { name: 'membercount', description: 'Show total, human, and bot member counts.', usage: '/membercount' },
      { name: 'serverinfo', description: 'Display server stats, owner, boosts, and creation date.', usage: '/serverinfo' },
      { name: 'userinfo', description: 'Show account details, roles, and join dates.', usage: '/userinfo [user]' },
      { name: 'serveravatar', description: "View the server's icon at full size.", usage: '/serveravatar' },
      { name: 'serverbanner', description: "View the server's banner image.", usage: '/serverbanner' },
      { name: 'system', description: 'Show system and runtime information.', usage: '/system' },
    ],
  },
  {
    id: 'economy',
    label: 'Economy',
    description: 'Wallet, bank, work, rob, shop, and leaderboards.',
    icon: CircleDollarSign,
    commands: [
      {
        name: 'economy',
        description: 'Server economy — balance, daily/weekly rewards, work, rob, shop, and leaderboard.',
        usage: '/economy <balance|daily|work|shop|…>',
      },
    ],
  },
  {
    id: 'rank',
    label: 'Rank',
    description: 'XP leveling, rank cards, and level roles.',
    icon: Trophy,
    commands: [
      {
        name: 'rank',
        description: 'View rank cards, leaderboards, and configure leveling (opt-in per server).',
        usage: '/rank <show|leaderboard|config|…>',
        permission: 'Manage Guild (config)',
        howToUse: 'Leveling is off by default — enable with `/rank config enabled:true`.',
      },
    ],
  },
  {
    id: 'profile',
    label: 'Profile',
    description: 'Per-server user profiles with age, bio, and more.',
    icon: UserRound,
    commands: [
      {
        name: 'profile',
        description: 'Show or edit your server profile card.',
        usage: '/profile <show|set-age|set-description|…>',
      },
    ],
  },
  {
    id: 'greeting',
    label: 'Greeting',
    description: 'Welcome and farewell messages.',
    icon: PartyPopper,
    commands: [
      {
        name: 'greet',
        description: 'Configure welcome messages for new members.',
        usage: '/greet',
        permission: 'Manage Guild',
      },
      {
        name: 'farewell',
        description: 'Configure farewell messages when members leave.',
        usage: '/farewell',
        permission: 'Manage Guild',
      },
    ],
  },
  {
    id: 'custom_roles',
    label: 'Custom Roles',
    description: 'Reaction roles, buttons, selects, and autorole.',
    icon: Users,
    commands: [
      {
        name: 'autorole',
        description: 'Automatically assign roles when members join.',
        usage: '/autorole',
        permission: 'Manage Roles',
      },
      {
        name: 'rolereaction',
        description: 'Create reaction-role panels.',
        usage: '/rolereaction',
        permission: 'Manage Roles',
      },
      {
        name: 'rolebutton',
        description: 'Create button-role panels.',
        usage: '/rolebutton',
        permission: 'Manage Roles',
      },
      {
        name: 'roleselect',
        description: 'Create select-menu role panels.',
        usage: '/roleselect',
        permission: 'Manage Roles',
      },
    ],
  },
  {
    id: 'feedback',
    label: 'Feedback',
    description: 'Suggestions and bug reports.',
    icon: MessageSquareHeart,
    commands: [
      { name: 'suggest', description: 'Submit a suggestion to the configured channel.', usage: '/suggest <text>' },
      {
        name: 'setsuggest',
        description: 'Set the suggestions channel for this server.',
        usage: '/setsuggest',
        permission: 'Manage Guild',
      },
      {
        name: 'report',
        description: 'Report a bug or issue to the bot developers.',
        usage: '/report <message>',
      },
    ],
  },
  {
    id: 'social',
    label: 'Social',
    description: 'YouTube, Twitch, Kick, X, and Instagram notifications.',
    icon: Headphones,
    commands: [
      {
        name: 'social',
        description: 'Subscribe to creators and get notified on new posts or streams.',
        usage: '/social <youtube|twitch|kick|x|instagram> …',
        permission: 'Manage Guild',
        howToUse: 'Pick a platform, then subscribe / list / test. Example: `/social Instagram subscribe`.',
      },
      {
        name: 'socialembed',
        description: 'Fix or enhance embeds for social media links.',
        usage: '/socialembed',
        permission: 'Manage Guild',
      },
    ],
  },
  {
    id: 'fun',
    label: 'Fun',
    description: 'Memes, entertainment, and roleplay actions.',
    icon: Laugh,
    commands: [
      { name: 'fun', description: 'Fun commands like memes and random entertainment.', usage: '/fun <action>' },
      { name: 'roleplay', description: 'Roleplay actions like hug, kiss, slap, and more.', usage: '/roleplay <action> [user]' },
    ],
  },
  {
    id: 'games',
    label: 'Games',
    description: 'Mini-games for your server.',
    icon: Gamepad2,
    commands: [
      {
        name: 'game',
        description: 'Play mini-games such as hangman and rock-paper-scissors.',
        usage: '/game <hangman|rps|…>',
      },
    ],
  },
  {
    id: 'others',
    label: 'Giveaways',
    description: 'Run and manage giveaways.',
    icon: Gift,
    commands: [
      {
        name: 'giveaway',
        description: 'Start, end, reroll, and manage giveaways.',
        usage: '/giveaway <start|end|reroll|…>',
        permission: 'Manage Guild',
      },
    ],
  },
  {
    id: 'ticket',
    label: 'Tickets',
    description: 'Support ticket panels and controls.',
    icon: Ticket,
    commands: [
      {
        name: 'ticket',
        description: 'Set up ticket panels, categories, and staff tools.',
        usage: '/ticket <panel|setup|…>',
        permission: 'Manage Guild',
      },
    ],
  },
  {
    id: 'f1',
    label: 'F1',
    description: 'Formula 1 standings, schedules, and results.',
    icon: Trophy,
    commands: [
      {
        name: 'f1',
        description: 'View F1 race schedules, standings, and results.',
        usage: '/f1 <schedule|standings|…>',
      },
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
  'economy',
  'rank',
  'schedule',
  'tempvoice',
  'help',
  'spotify',
] as const;
