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

/** Build a catalog entry. `name` is what users see/search (e.g. "spotify link"). */
function cmd(
  name: string,
  description: string,
  opts?: { usage?: string; permission?: string; howToUse?: string },
): BotCommand {
  return {
    name,
    description,
    usage: opts?.usage ?? `/${name}`,
    permission: opts?.permission,
    howToUse: opts?.howToUse,
  };
}

const music: BotCommand[] = [
  cmd('play', 'Play a song, playlist, or search query from Spotify and supported sources.', {
    usage: '/play <query>',
    howToUse: 'Type a song name, artist, Spotify link, or URL.',
  }),
  cmd('pause', 'Pause the current track without clearing the queue.'),
  cmd('resume', 'Resume playback when the player is paused.'),
  cmd('skip', 'Skip the currently playing track.'),
  cmd('stop', 'Stop playback and clear the music queue.'),
  cmd('clearqueue', 'Remove all upcoming tracks without stopping the current song.'),
  cmd('queue', 'View the current music queue.'),
  cmd('nowplaying', 'Show the currently playing track with progress and controls.'),
  cmd('volume', 'Set the playback volume from 0 to 100.', { usage: '/volume <0-100>' }),
  cmd('loop', 'Toggle loop mode for the current track or entire queue.'),
  cmd('autoplay', 'Enable or disable autoplay when the queue ends.'),
  cmd('join', 'Make the bot join your current voice channel.'),
  cmd('leave', 'Disconnect the bot from the voice channel.'),
  cmd('filter', 'Apply audio filters like bass boost.', { usage: '/filter <filter>' }),
  cmd('247', 'Toggle 24/7 mode to keep the bot in voice when idle.'),
  cmd('lyrics', 'Show synced or plain lyrics for the current track.'),

  cmd('playlist create', 'Create a saved playlist.', { usage: '/playlist create <name>' }),
  cmd('playlist view', 'View tracks in a saved playlist.', { usage: '/playlist view <name>' }),
  cmd('playlist play', 'Queue and play a saved playlist.', { usage: '/playlist play <name>' }),
  cmd('playlist add', 'Add a track to a playlist.', { usage: '/playlist add <name> <query>' }),
  cmd('playlist remove', 'Remove a track from a playlist by position.', {
    usage: '/playlist remove <name> <position>',
  }),
  cmd('playlist delete', 'Delete a saved playlist.', { usage: '/playlist delete <name>' }),

  cmd('music theme', 'Set the server music card theme and light/dark mode.', {
    usage: '/music theme [theme] [mode] [preview]',
  }),
  cmd('music setup', 'Create the single-card #aira-music panel.', {
    usage: '/music setup [category]',
    permission: 'Administrator',
  }),
  cmd('music reset', 'Reset the existing music panel for this server.', {
    permission: 'Administrator',
  }),
  cmd('music help', 'Show all music commands and panel tips.'),
  cmd('music listbots', 'List music fleet players and their status.'),
  cmd('music fleet setup', 'Set up multi-bot fleet cards (Player 1–3).', {
    permission: 'Administrator',
  }),
  cmd('music fleet invite', 'Get invite links for fleet worker bots.', {
    permission: 'Administrator',
  }),
  cmd('music lastfm help', 'Show Last.fm command help.'),
  cmd('music lastfm login', 'Connect your Last.fm account.'),
  cmd('music lastfm unlink', 'Disconnect your Last.fm account.'),
  cmd('music lastfm me', 'Show your Last.fm connection status.'),
  cmd('music lastfm config', 'Turn Last.fm scrobbling on or off.', {
    usage: '/music lastfm config <power>',
  }),

  cmd('spotify help', 'Show Spotify command help.'),
  cmd('spotify link', 'Connect your Spotify account.'),
  cmd('spotify unlink', 'Disconnect your Spotify account.'),
  cmd('spotify me', 'Show your linked Spotify profile.'),
  cmd('spotify playlists', 'Browse and play your Spotify playlists.'),
  cmd('spotify playlist', 'Play a Spotify playlist by name.', {
    usage: '/spotify playlist <name>',
  }),
  cmd('spotify liked', 'Queue your Liked Songs (up to 100).'),
  cmd('spotify recent', 'Queue recently played tracks (up to 50).'),

  cmd('lastfm help', 'Show Last.fm help (prefix alias of music lastfm).', {
    usage: 'lastfm help · /music lastfm help',
  }),
  cmd('lastfm login', 'Connect Last.fm (prefix).', { usage: 'lastfm login · /music lastfm login' }),
  cmd('lastfm unlink', 'Disconnect Last.fm (prefix).', {
    usage: 'lastfm unlink · /music lastfm unlink',
  }),
  cmd('lastfm me', 'Show Last.fm status (prefix).', { usage: 'lastfm me · /music lastfm me' }),
  cmd('lastfm config', 'Toggle scrobbling (prefix).', {
    usage: 'lastfm config on|off · /music lastfm config',
  }),
];

const moderation: BotCommand[] = [
  cmd('ban', 'Permanently ban a user from the server.', {
    usage: '/ban <user> [reason]',
    permission: 'Ban Members',
  }),
  cmd('unban', 'Remove a ban and allow a user to rejoin.', {
    usage: '/unban <user_id>',
    permission: 'Ban Members',
  }),
  cmd('kick', 'Remove a member without banning them.', {
    usage: '/kick <user> [reason]',
    permission: 'Kick Members',
  }),
  cmd('timeout', 'Temporarily restrict a member from chatting and voice.', {
    usage: '/timeout <user> <duration> [reason]',
    permission: 'Moderate Members',
  }),
  cmd('untimeout', 'Remove an active timeout from a member.', {
    usage: '/untimeout <user>',
    permission: 'Moderate Members',
  }),
  cmd('warn', 'Issue a formal warning stored in the moderation log.', {
    usage: '/warn <user> [reason]',
    permission: 'Moderate Members',
  }),
  cmd('clear', 'Bulk-delete messages in the current channel.', {
    usage: '/clear <amount>',
    permission: 'Manage Messages',
  }),
  cmd('purge bots', 'Delete messages sent by bots.', { permission: 'Manage Messages' }),
  cmd('purge embeds', 'Delete messages that contain embeds.', { permission: 'Manage Messages' }),
  cmd('purge humans', 'Delete messages sent by humans.', { permission: 'Manage Messages' }),
  cmd('purge images', 'Delete messages that contain images.', { permission: 'Manage Messages' }),
  cmd('purge invites', 'Delete messages that contain invites.', { permission: 'Manage Messages' }),
  cmd('purge links', 'Delete messages that contain links.', { permission: 'Manage Messages' }),
  cmd('purge mentions', 'Delete messages that contain mentions.', {
    permission: 'Manage Messages',
  }),
  cmd('purge normal', 'Delete messages with advanced text filters.', {
    usage: '/purge normal [filters]',
    permission: 'Manage Messages',
  }),
  cmd('lock', 'Prevent members from sending messages in a channel.', {
    usage: '/lock [channel]',
    permission: 'Manage Channels',
  }),
  cmd('unlock', 'Restore send permissions on a locked channel.', {
    usage: '/unlock [channel]',
    permission: 'Manage Channels',
  }),
  cmd('hide', 'Hide a channel from everyone except staff.', {
    usage: '/hide [channel]',
    permission: 'Manage Channels',
  }),
  cmd('unhide', 'Make a hidden channel visible again.', {
    usage: '/unhide [channel]',
    permission: 'Manage Channels',
  }),
  cmd('mutetext', "Remove a member's ability to send messages.", {
    usage: '/mutetext <user>',
    permission: 'Moderate Members',
  }),
  cmd('unmutetext', 'Restore text permissions for a muted member.', {
    usage: '/unmutetext <user>',
    permission: 'Moderate Members',
  }),
  cmd('mutevoice', 'Server-mute a member in voice channels.', {
    usage: '/mutevoice <user>',
    permission: 'Moderate Members',
  }),
  cmd('unmutevoice', 'Remove server voice mute from a member.', {
    usage: '/unmutevoice <user>',
    permission: 'Moderate Members',
  }),
  cmd('move', 'Move a member to another voice channel.', {
    usage: '/move <user> <channel>',
    permission: 'Move Members',
  }),
  cmd('moveme', 'Move yourself to another voice channel.', { usage: '/moveme <channel>' }),
  cmd('vckick', 'Disconnect a member from their voice channel.', {
    usage: '/vckick <user>',
    permission: 'Move Members',
  }),
  cmd('nick', "Change a member's nickname on the server.", {
    usage: '/nick <user> <name>',
    permission: 'Manage Nicknames',
  }),
  cmd('role give', 'Give a role to a member.', {
    usage: '/role give <user> <role>',
    permission: 'Manage Roles',
  }),
  cmd('role all', 'Add or remove a role from everyone / humans / bots.', {
    usage: '/role all <action> <role> [type]',
    permission: 'Manage Roles',
  }),
  cmd('role human', 'Add a role to all human members.', {
    usage: '/role human <role>',
    permission: 'Manage Roles',
  }),
  cmd('role bot', 'Add a role to all bots.', {
    usage: '/role bot <role>',
    permission: 'Manage Roles',
  }),
  cmd('role create', 'Create a new role.', {
    usage: '/role create <name>',
    permission: 'Manage Roles',
  }),
  cmd('role config', 'Configure an existing role.', {
    usage: '/role config <role>',
    permission: 'Manage Roles',
  }),
  cmd('rolelist', 'List all roles in the server with member counts.'),
  cmd('roleinfo', 'Show details about a specific role.', { usage: '/roleinfo <role>' }),
  cmd('temprole', 'Assign a role that expires after a duration.', {
    usage: '/temprole <user> <role> <duration>',
    permission: 'Manage Roles',
  }),
  cmd('prison', 'Send a member to the configured jail role and channel.', {
    usage: '/prison <user> [reason]',
    permission: 'Moderate Members',
  }),
  cmd('nuke', 'Clone and replace a channel to wipe all messages.', {
    permission: 'Manage Channels',
  }),
  cmd('snipe', 'Retrieve the last deleted message in the channel.'),
  cmd('steal add', 'Add an emoji or sticker from a URL or emoji.', {
    usage: '/steal add <url_or_emoji>',
    permission: 'Manage Expressions',
  }),
  cmd('steal help', 'Show help for the steal command.'),
  cmd('prefix set', 'Change the server command prefix.', {
    usage: '/prefix set <prefix>',
    permission: 'Manage Guild',
  }),
  cmd('prefix reset', 'Reset the server prefix to default.', { permission: 'Manage Guild' }),
  cmd('prefix show', 'Show the current server prefix.'),
  cmd('moderation', 'Open the moderation help panel.'),
];

const security: BotCommand[] = [
  cmd('antinuke help', 'Show antinuke help.', { permission: 'Administrator' }),
  cmd('antinuke setup', 'Interactive antinuke setup with advanced configuration.', {
    permission: 'Administrator',
  }),
  cmd('antinuke enable', 'Enable antinuke.', { permission: 'Administrator' }),
  cmd('antinuke disable', 'Disable antinuke.', { permission: 'Administrator' }),
  cmd('antinuke status', 'Check antinuke status.', { permission: 'Administrator' }),
  cmd('antinuke punishment', 'Set antinuke punishment.', { permission: 'Administrator' }),
  cmd('antinuke scan', 'Scan for vulnerabilities.', { permission: 'Administrator' }),
  cmd('antinuke logs', 'Set the antinuke log channel.', {
    usage: '/antinuke logs <channel>',
    permission: 'Administrator',
  }),
  cmd('extraowner', 'Grant trusted users extra owner-level antinuke access.', {
    usage: '/extraowner <user>',
    permission: 'Administrator',
  }),
  cmd('jail help', 'Show jail help.', { permission: 'Administrator' }),
  cmd('jail setup', 'Setup the jail system.', { permission: 'Administrator' }),
  cmd('jail enable', 'Enable the jail system.', { permission: 'Administrator' }),
  cmd('jail disable', 'Disable the jail system.', { permission: 'Administrator' }),
  cmd('jail reset', 'Reset the jail system.', { permission: 'Administrator' }),
  cmd('jail list', 'List jailed users.', { permission: 'Administrator' }),
  cmd('jail add', 'Jail a user.', {
    usage: '/jail add <user> [reason]',
    permission: 'Administrator',
  }),
  cmd('jail remove', 'Unjail a user.', {
    usage: '/jail remove <user>',
    permission: 'Administrator',
  }),
  cmd('jail log', 'Configure jail logging.', {
    usage: '/jail log <action> [channel]',
    permission: 'Administrator',
  }),
  cmd('whitelist help', 'Show whitelist help.', { permission: 'Administrator' }),
  cmd('whitelist add', 'Whitelist a user or role from antinuke.', {
    usage: '/whitelist add [user] [role]',
    permission: 'Administrator',
  }),
  cmd('whitelist remove', 'Remove a user or role from the whitelist.', {
    usage: '/whitelist remove [user] [role]',
    permission: 'Administrator',
  }),
  cmd('whitelist view', 'View whitelisted users and roles.', { permission: 'Administrator' }),
  cmd('whitelist reset', 'Reset the whitelist.', { permission: 'Administrator' }),
  cmd('security scam help', 'Show scam shield help.', { permission: 'Administrator' }),
  cmd('security scam setup', 'Configure scam image logging, action, and flagging.', {
    permission: 'Administrator',
  }),
  cmd('security honeypot help', 'Show honeypot help.', { permission: 'Administrator' }),
  cmd('security honeypot config', 'Configure the honeypot trap channel, logs, and action.', {
    permission: 'Administrator',
  }),
  cmd('security curfew help', 'Show curfew help.', { permission: 'Administrator' }),
  cmd('security curfew config', 'Configure the curfew schedule and options.', {
    permission: 'Administrator',
  }),
];

const automod: BotCommand[] = [
  cmd('automod help', 'Show automod help menu.', { permission: 'Manage Guild' }),
  cmd('automod enable', 'Enable the automod system.', { permission: 'Manage Guild' }),
  cmd('automod disable', 'Disable the automod system.', { permission: 'Manage Guild' }),
  cmd('automod config', 'Configure automod rules.', { permission: 'Manage Guild' }),
  cmd('automod punishment', 'Set automod punishment type.', { permission: 'Manage Guild' }),
  cmd('automod add', 'Add an automod rule.', {
    usage: '/automod add <rule_type>',
    permission: 'Manage Guild',
  }),
  cmd('automod remove', 'Remove an automod rule.', {
    usage: '/automod remove <rule_type>',
    permission: 'Manage Guild',
  }),
  cmd('automod reset', 'Remove all automod rules.', { permission: 'Manage Guild' }),
  cmd('automod logs set', 'Set the automod logs channel.', {
    usage: '/automod logs set <channel>',
    permission: 'Manage Guild',
  }),
  cmd('automod logs remove', 'Remove the automod logs channel.', { permission: 'Manage Guild' }),
  cmd('automod wl user_add', 'Whitelist a user from automod.', {
    usage: '/automod wl user_add <user>',
    permission: 'Manage Guild',
  }),
  cmd('automod wl user_remove', 'Remove a user from the automod whitelist.', {
    usage: '/automod wl user_remove <user>',
    permission: 'Manage Guild',
  }),
  cmd('automod wl role_add', 'Whitelist a role from automod.', {
    usage: '/automod wl role_add <role>',
    permission: 'Manage Guild',
  }),
  cmd('automod wl role_remove', 'Remove a role from the automod whitelist.', {
    usage: '/automod wl role_remove <role>',
    permission: 'Manage Guild',
  }),
  cmd('automod wl list', 'List automod whitelist entries.', { permission: 'Manage Guild' }),
];

const utility: BotCommand[] = [
  cmd('help', 'Open the interactive help menu with all categories.'),
  cmd('ping', 'Check bot latency and API response time.'),
  cmd('stats', 'View bot uptime, server count, and resource usage.'),
  cmd('afk', 'Set an AFK status that replies when others mention you.', {
    usage: '/afk [message]',
  }),
  cmd('schedule', 'Open the reminders menu — create, list, or delete reminders.', {
    howToUse: 'Duration examples: 30m, 2h, 1d2h. Prefix aliases: remind, reminder.',
  }),
  cmd('avatar', "Display a user's avatar in full resolution.", { usage: '/avatar [user]' }),
  cmd('banner', "Show a user's profile banner.", { usage: '/banner [user]' }),
  cmd('invite', 'Get the bot invite link with recommended permissions.'),
  cmd('invites leaderboard', 'Show the invite leaderboard for this server.'),
  cmd('invites add', 'Manually add invites to a member.', {
    usage: '/invites add <member> <amount>',
    permission: 'Administrator',
  }),
  cmd('invites remove', 'Manually remove invites from a member.', {
    usage: '/invites remove <member> <amount>',
    permission: 'Administrator',
  }),
  cmd('invites reset', 'Reset all invite data in this server.', { permission: 'Administrator' }),
  cmd('counter help', 'Show counter commands and placeholders.', { permission: 'Manage Channels' }),
  cmd('counter enable', 'Enable a counter channel with a name template.', {
    usage: '/counter enable <channel> <name>',
    permission: 'Manage Channels',
  }),
  cmd('counter disable', 'Disable a counter channel.', {
    usage: '/counter disable <channel> [scope]',
    permission: 'Manage Channels',
  }),
  cmd('membercount', 'Show total, human, and bot member counts.'),
  cmd('serverinfo', 'Display server stats, owner, boosts, and creation date.'),
  cmd('userinfo', 'Show account details, roles, and join dates.', { usage: '/userinfo [user]' }),
  cmd('serveravatar', "View the server's icon at full size."),
  cmd('serverbanner', "View the server's banner image."),
  cmd('system', 'Show system and runtime information.'),
];

const economy: BotCommand[] = [
  cmd('economy help', 'Show economy commands.'),
  cmd('economy balance', 'Check wallet and bank balance.', { usage: '/economy balance [user]' }),
  cmd('economy deposit', 'Deposit coins into your bank.', {
    usage: '/economy deposit <amount|all>',
  }),
  cmd('economy withdraw', 'Withdraw coins from your bank.', {
    usage: '/economy withdraw <amount|all>',
  }),
  cmd('economy pay', 'Pay another member.', { usage: '/economy pay <member> <amount>' }),
  cmd('economy daily', 'Claim your daily reward.'),
  cmd('economy weekly', 'Claim your weekly reward.'),
  cmd('economy monthly', 'Claim your monthly reward.'),
  cmd('economy work', 'Work for a random payout.'),
  cmd('economy rob', 'Attempt to rob another member.', { usage: '/economy rob <member>' }),
  cmd('economy shop', 'Browse and buy roles with coins.'),
  cmd('economy leaderboard', 'Top balances in this server.'),
  cmd('economy balance-add', 'Add coins to a member (admin).', {
    usage: '/economy balance-add <member> <amount>',
    permission: 'Administrator',
  }),
  cmd('economy balance-remove', 'Remove coins from a member (admin).', {
    usage: '/economy balance-remove <member> <amount>',
    permission: 'Administrator',
  }),
  cmd('economy config', 'Enable or disable economy for this server.', {
    usage: '/economy config <enabled>',
    permission: 'Administrator',
  }),
  cmd('economy role add', 'Add a role to the shop.', {
    usage: '/economy role add <role> <price> [boost]',
    permission: 'Administrator',
  }),
  cmd('economy role remove', 'Remove a role from the shop.', {
    usage: '/economy role remove <role>',
    permission: 'Administrator',
  }),
  cmd('economy role list', 'List roles in the shop.'),
  cmd('economy set-money', 'Set reward amounts.', {
    usage: '/economy set-money <type> <amount>',
    permission: 'Administrator',
  }),
  cmd('economy set-cooldown', 'Set reward cooldowns.', {
    usage: '/economy set-cooldown <type>',
    permission: 'Administrator',
  }),
];

const rank: BotCommand[] = [
  cmd('rank help', 'Show rank commands.'),
  cmd('rank show', 'View a rank card.', { usage: '/rank show [user]' }),
  cmd('rank leaderboard', 'Top levels in this server.'),
  cmd('rank config', 'Enable or disable XP gain (opt-in per server).', {
    usage: '/rank config <enabled>',
    permission: 'Manage Guild',
  }),
  cmd('rank announce', 'Configure level-up announcements.', {
    usage: '/rank announce <enabled> [channel]',
    permission: 'Manage Guild',
  }),
  cmd('rank message', 'Set or reset the level-up message.', {
    usage: '/rank message <action> [text]',
    permission: 'Manage Guild',
  }),
  cmd('rank ignore-channels', 'Ignore XP gain in specific channels.', {
    usage: '/rank ignore-channels <action> [channel]',
    permission: 'Manage Guild',
  }),
  cmd('rank set-cooldown', 'Set XP cooldown in milliseconds.', {
    usage: '/rank set-cooldown <ms>',
    permission: 'Manage Guild',
  }),
  cmd('rank ureset', "Reset a member's XP.", {
    usage: '/rank ureset <member>',
    permission: 'Administrator',
  }),
  cmd('rank reset-guild', 'Reset all XP in this server.', {
    usage: '/rank reset-guild <confirm>',
    permission: 'Administrator',
  }),
  cmd('rank roles add', 'Add a level role reward.', {
    usage: '/rank roles add <role> <level>',
    permission: 'Manage Guild',
  }),
  cmd('rank roles remove', 'Remove a level role reward.', {
    usage: '/rank roles remove <role>',
    permission: 'Manage Guild',
  }),
  cmd('rank roles list', 'List configured role rewards.', { permission: 'Manage Guild' }),
];

const profile: BotCommand[] = [
  cmd('profile help', 'Show profile commands.'),
  cmd('profile show', 'View a profile card.', { usage: '/profile show [user]' }),
  cmd('profile set-age', 'Set your age.', { usage: '/profile set-age <age>' }),
  cmd('profile set-description', 'Set your bio.', {
    usage: '/profile set-description <description>',
  }),
  cmd('profile set-gender', 'Set your gender.', { usage: '/profile set-gender <gender>' }),
  cmd('profile set-pronoun', 'Set your pronouns.', { usage: '/profile set-pronoun <pronoun>' }),
  cmd('profile set-birthday', 'Set your birthday.'),
];

const greeting: BotCommand[] = [
  cmd('greet setup', 'Interactive welcome setup wizard.', { permission: 'Manage Guild' }),
  cmd('greet config', 'View current welcome settings.', { permission: 'Manage Guild' }),
  cmd('greet test', 'Preview the welcome message.', { permission: 'Manage Guild' }),
  cmd('greet enable', 'Turn welcome messages on or off.', {
    usage: '/greet enable <enabled>',
    permission: 'Manage Guild',
  }),
  cmd('greet reset', 'Reset welcome configuration.', { permission: 'Manage Guild' }),
  cmd('farewell setup', 'Interactive farewell setup wizard.', { permission: 'Manage Guild' }),
  cmd('farewell config', 'View current farewell settings.', { permission: 'Manage Guild' }),
  cmd('farewell test', 'Preview the farewell message.', { permission: 'Manage Guild' }),
  cmd('farewell enable', 'Turn farewell messages on or off.', {
    usage: '/farewell enable <enabled>',
    permission: 'Manage Guild',
  }),
  cmd('farewell reset', 'Reset farewell configuration.', { permission: 'Manage Guild' }),
];

const customRoles: BotCommand[] = [
  cmd('autorole help', 'Show autorole commands.', { permission: 'Manage Roles' }),
  cmd('autorole set', 'Set roles assigned on join.', {
    usage: '/autorole set <roles> [role2] [role3]',
    permission: 'Manage Roles',
  }),
  cmd('autorole list', 'List configured autoroles.', { permission: 'Manage Roles' }),
  cmd('autorole clear', 'Remove all autoroles.', { permission: 'Manage Roles' }),
  cmd('rolereaction help', 'Show reaction role commands.', { permission: 'Manage Roles' }),
  cmd('rolereaction add', 'Add a reaction role to a message.', {
    usage: '/rolereaction add <message_id> <emoji> <role>',
    permission: 'Manage Roles',
  }),
  cmd('rolebutton help', 'Show role button commands.', { permission: 'Manage Roles' }),
  cmd('rolebutton add', 'Add a button role to a bot message.', {
    usage: '/rolebutton add <message_id> <emoji> <role>',
    permission: 'Manage Roles',
  }),
  cmd('rolebutton remove', 'Remove a button role.', {
    usage: '/rolebutton remove <message_id> <emoji>',
    permission: 'Manage Roles',
  }),
  cmd('roleselect help', 'Show role select commands.', { permission: 'Manage Roles' }),
  cmd('roleselect add', 'Add a select-menu role option.', {
    usage: '/roleselect add <message_id> <role> <label> [description]',
    permission: 'Manage Roles',
  }),
  cmd('roleselect remove', 'Remove a select-menu role option.', {
    usage: '/roleselect remove <message_id> <role>',
    permission: 'Manage Roles',
  }),
  cmd('roleselect save', 'Save / publish a role select menu message.', {
    usage: '/roleselect save <message_id>',
    permission: 'Manage Roles',
  }),
];

const feedback: BotCommand[] = [
  cmd('suggest', 'Submit a suggestion to the configured channel.', {
    usage: '/suggest <text>',
  }),
  cmd('setsuggest help', 'Show suggestion setup commands.', { permission: 'Manage Guild' }),
  cmd('setsuggest channel', 'Set the suggestions channel.', {
    usage: '/setsuggest channel <channel>',
    permission: 'Manage Guild',
  }),
  cmd('setsuggest config', 'Enable or disable suggestions.', {
    usage: '/setsuggest config <enabled>',
    permission: 'Manage Guild',
  }),
  cmd('report', 'Report a bug or issue to the bot developers.', {
    usage: '/report <message>',
  }),
];

const socialPlatforms = ['youtube', 'twitch', 'kicklive', 'x', 'instagram'] as const;
const social: BotCommand[] = [
  cmd('social help', 'Show all social notification commands.'),
  ...socialPlatforms.flatMap((p) => [
    cmd(`social ${p} subscribe`, `Subscribe to a ${p} creator for alerts.`, {
      usage: `/social ${p} subscribe`,
      permission: 'Manage Guild',
    }),
    cmd(`social ${p} unsubscribe`, `Remove a ${p} subscription.`, {
      usage: `/social ${p} unsubscribe`,
      permission: 'Manage Guild',
    }),
    cmd(`social ${p} list`, `List ${p} subscriptions in this server.`, {
      permission: 'Manage Guild',
    }),
    cmd(`social ${p} test`, `Send a test alert for a ${p} subscription.`, {
      permission: 'Manage Guild',
    }),
    cmd(`social ${p} find`, `Search for a ${p} creator.`, {
      usage: `/social ${p} find <query>`,
      permission: 'Manage Guild',
    }),
    cmd(`social ${p} edit`, `Edit an existing ${p} subscription.`, {
      usage: `/social ${p} edit`,
      permission: 'Manage Guild',
    }),
  ]),
  cmd('socialembed help', 'Show how social embed fixing works.'),
  cmd('socialembed fix', 'Fix or enhance a social media URL embed.', {
    usage: '/socialembed fix <url>',
  }),
  cmd('socialembed toggle', 'Enable or disable automatic link fixing in this server.', {
    permission: 'Manage Guild',
  }),
];

const fun: BotCommand[] = [
  cmd('fun meme', 'Send a meme from Reddit.'),
  cmd('fun hack', 'Fake-hack a user.', { usage: '/fun hack <user>' }),
  cmd('fun howgay', 'Rate how gay a user is.', { usage: '/fun howgay <user>' }),
  cmd('fun howdumb', 'Rate how dumb a user is.', { usage: '/fun howdumb <user>' }),
  cmd('fun simprate', "Rate a user's simp level.", { usage: '/fun simprate [user]' }),
  cmd('fun kill', 'Fake-kill a user.', { usage: '/fun kill <user>' }),
  cmd('fun bully', 'Bully a user.', { usage: '/fun bully <user>' }),
  cmd('fun backshots', 'Send a backshots joke.', { usage: '/fun backshots <user>' }),
  cmd('fun lick', 'Lick a user.', { usage: '/fun lick <user>' }),
  cmd('fun dare', 'Get a random dare challenge.'),
  cmd('fun truth', 'Get a random truth question.'),
  cmd('fun pickup', 'Get a random pickup line.'),
  cmd('fun nitro', 'Generate a fake nitro gift link.'),
  cmd('fun wizz', 'Fake server destruction command.'),
  cmd('fun help', 'List fun subcommands.'),
  cmd('roleplay hug', 'Give someone a warm hug.', { usage: '/roleplay hug <user>' }),
  cmd('roleplay kiss', 'Kiss someone.', { usage: '/roleplay kiss <user>' }),
  cmd('roleplay lick', 'Lick someone.', { usage: '/roleplay lick <user>' }),
  cmd('roleplay pat', 'Pat someone.', { usage: '/roleplay pat <user>' }),
  cmd('roleplay slap', 'Slap someone.', { usage: '/roleplay slap <user>' }),
  cmd('roleplay tickle', 'Tickle someone.', { usage: '/roleplay tickle <user>' }),
  cmd('roleplay poke', 'Poke someone.', { usage: '/roleplay poke <user>' }),
  cmd('roleplay deathstare', 'Death-stare someone.', { usage: '/roleplay deathstare <user>' }),
  cmd('roleplay kill', 'Fake-kill someone.', { usage: '/roleplay kill <user>' }),
  cmd('roleplay dance', 'Dance.'),
  cmd('roleplay cry', 'Cry.'),
  cmd('roleplay laugh', 'Laugh.'),
  cmd('roleplay smile', 'Smile.'),
  cmd('roleplay blush', 'Blush.'),
  cmd('roleplay wink', 'Wink.'),
  cmd('roleplay thumbsup', 'Give a thumbs up.'),
  cmd('roleplay clap', 'Clap.'),
  cmd('roleplay bow', 'Bow.'),
  cmd('roleplay salute', 'Salute.'),
  cmd('roleplay facepalm', 'Facepalm.'),
  cmd('roleplay shrug', 'Shrug.'),
  cmd('roleplay sleep', 'Sleep.'),
  cmd('roleplay eat', 'Eat.'),
  cmd('roleplay run', 'Run.'),
];

const games: BotCommand[] = [
  cmd('game help', 'Show games help.'),
  cmd('game coinflip', 'Flip a coin.'),
  cmd('game roll', 'Roll dice.', { usage: '/game roll [dice] [sides]' }),
  cmd('game hangman', 'Create a community game of hangman.'),
  cmd('game rps', 'Challenge someone to rock-paper-scissors.', {
    usage: '/game rps <opponent>',
  }),
];

const giveaways: BotCommand[] = [
  cmd('giveaway help', 'Show giveaway commands.'),
  cmd('giveaway create', 'Start a giveaway.', {
    usage: '/giveaway create <winners> <time> <prize> [requirement]',
    permission: 'Manage Guild',
  }),
  cmd('giveaway end', 'End a giveaway early.', {
    usage: '/giveaway end <message_id>',
    permission: 'Manage Guild',
  }),
  cmd('giveaway reroll', 'Reroll giveaway winners.', {
    usage: '/giveaway reroll <message_id>',
    permission: 'Manage Guild',
  }),
  cmd('giveaway list-entries', 'List entries for a giveaway.', {
    usage: '/giveaway list-entries <message_id>',
    permission: 'Manage Guild',
  }),
  cmd('giveaway get-data', 'Get data for a giveaway.', {
    usage: '/giveaway get-data <message_id>',
    permission: 'Manage Guild',
  }),
  cmd('giveaway get-all', 'List active giveaways in this server.', {
    permission: 'Manage Guild',
  }),
];

const ticket: BotCommand[] = [
  cmd('ticket help', 'Show ticket system help.'),
  cmd('ticket setup', 'Start panel setup workflow.', { permission: 'Manage Guild' }),
  cmd('ticket panel', 'Manage / resend a ticket panel.', { permission: 'Manage Guild' }),
  cmd('ticket settings', 'Manage existing panels.', { permission: 'Manage Guild' }),
  cmd('ticket delete-panel', 'Delete a ticket panel.', {
    usage: '/ticket delete-panel <name>',
    permission: 'Manage Guild',
  }),
  cmd('ticket add', 'Add a user or role to the current ticket.', {
    usage: '/ticket add <target>',
  }),
  cmd('ticket remove', 'Remove a user or role from the current ticket.', {
    usage: '/ticket remove <target>',
  }),
  cmd('ticket close', 'Close the current ticket.'),
  cmd('ticket rename', 'Rename the current ticket channel.', {
    usage: '/ticket rename <name>',
  }),
  cmd('ticket delete', 'Delete the current ticket channel.'),
  cmd('ticket transcript', 'Generate a ticket transcript.'),
  cmd('ticket stats', 'Show ticket statistics.'),
  cmd('ticket leaderboard', 'Show ticket leaderboard.'),
  cmd('ticket naming', 'Configure ticket channel naming format.', {
    permission: 'Manage Guild',
  }),
];

const f1: BotCommand[] = [
  cmd('f1 schedule', 'Current GP weekend — all session times.'),
  cmd('f1 calendar', 'Season calendar.', { usage: '/f1 calendar [year]' }),
  cmd('f1 next', 'Quick summary of the next race.'),
  cmd('f1 countdown', 'Soonest upcoming session with countdown.'),
  cmd('f1 last', 'Last race podium and fastest lap.'),
  cmd('f1 quali', 'Qualifying results.', { usage: '/f1 quali [round]' }),
  cmd('f1 sprint', 'Sprint results.', { usage: '/f1 sprint [round]' }),
  cmd('f1 grid', 'Starting grid.', { usage: '/f1 grid [round]' }),
  cmd('f1 standings', 'Championship standings.', {
    usage: '/f1 standings [championship] [year]',
  }),
  cmd('f1 help', 'F1 command list and credits.'),
  cmd('f1 prediction open', 'Open predictions for the next race (admin).', {
    permission: 'Administrator',
  }),
  cmd('f1 prediction close', 'Lock submissions before the race (admin).', {
    permission: 'Administrator',
  }),
  cmd('f1 prediction submit', 'Submit your podium and bonus picks.'),
  cmd('f1 prediction mine', 'View your picks for the current round.'),
  cmd('f1 prediction list', 'All submissions (hidden until close).'),
  cmd('f1 prediction score', 'Grade picks after the race (admin).', {
    permission: 'Administrator',
  }),
  cmd('f1 prediction leaderboard', 'Season points ranking for this server.'),
];

const tempVoice: BotCommand[] = [
  cmd('tempvoice help', 'Show TempVoice commands and permissions.'),
  cmd('tempvoice setup', 'Set up temp voice hubs and panels.', {
    usage: '/tempvoice setup [creator] [category] [panel]',
    permission: 'Manage Channels',
  }),
  cmd('tempvoice config', 'Configure a TempVoice setting.', {
    usage: '/tempvoice config <key> [value]',
    permission: 'Manage Channels',
  }),
  cmd('tempvoice interface', 'Send the control interface to a channel.', {
    usage: '/tempvoice interface [channel]',
    permission: 'Manage Channels',
  }),
  cmd('tempvoice name', 'Rename your temporary voice channel.', {
    usage: '/tempvoice name <name>',
  }),
  cmd('tempvoice limit', 'Set the user limit for your channel.', {
    usage: '/tempvoice limit <0-99>',
  }),
  cmd('tempvoice privacy', 'Set channel privacy mode.', {
    usage: '/tempvoice privacy <mode>',
  }),
  cmd('tempvoice waiting', 'Manage the waiting room.', {
    usage: '/tempvoice waiting <action> [user]',
  }),
  cmd('tempvoice chat', 'Create a private text thread for your channel.'),
  cmd('tempvoice trust', 'Trust a user in your channel.', {
    usage: '/tempvoice trust <user>',
  }),
  cmd('tempvoice untrust', 'Remove trust from a user.', {
    usage: '/tempvoice untrust <user>',
  }),
  cmd('tempvoice block', 'Block a user from your channel.', {
    usage: '/tempvoice block <user>',
  }),
  cmd('tempvoice unblock', 'Unblock a user.', { usage: '/tempvoice unblock <user>' }),
  cmd('tempvoice invite', 'Invite a user to your channel.', {
    usage: '/tempvoice invite <user>',
  }),
  cmd('tempvoice kick', 'Kick a user from your channel.', {
    usage: '/tempvoice kick <user>',
  }),
  cmd('tempvoice region', 'Set the voice region.', { usage: '/tempvoice region <region>' }),
  cmd('tempvoice claim', 'Claim ownership when the owner left.'),
  cmd('tempvoice transfer', 'Transfer ownership.', { usage: '/tempvoice transfer <user>' }),
  cmd('tempvoice delete', 'Delete your temporary voice channel.'),
  cmd('tempvoice info', 'Show your channel session info.'),
  cmd('tempvoice reset', 'Reset channel settings to server defaults.'),
  cmd('tempvoice password', 'Set or clear a channel password.', {
    usage: '/tempvoice password [password]',
  }),
  cmd('tempvoice bitrate', 'Set channel bitrate.', { usage: '/tempvoice bitrate <kbps>' }),
  cmd('tempvoice find', "Locate a user's temp voice channel.", {
    usage: '/tempvoice find <user>',
  }),
  cmd('tempvoice join', 'Join a password-protected channel.', {
    usage: '/tempvoice join <password>',
  }),
];

const logger: BotCommand[] = [
  cmd('logsetup', 'Configure log channels for moderation, messages, voice, and more.', {
    permission: 'Manage Guild',
  }),
];

const customize: BotCommand[] = [
  cmd('customize set', 'Set a custom bot profile for this server.', {
    usage: '/customize set [name] [avatar] [banner]',
    permission: 'Manage Guild',
  }),
  cmd('customize edit', 'Edit the custom bot profile for this server.', {
    usage: '/customize edit [name] [avatar] [banner]',
    permission: 'Manage Guild',
  }),
  cmd('customize remove', 'Remove the custom profile for this server.', {
    permission: 'Manage Guild',
  }),
  cmd('customize refresh', 'Refresh the profile for this server.', {
    permission: 'Manage Guild',
  }),
  cmd('customize status', 'Configure custom status text.', { permission: 'Manage Guild' }),
  cmd('customize activitytype', 'Set activity type (Playing, Listening, …).', {
    permission: 'Manage Guild',
  }),
  cmd('customize onlinestatus', 'Set online status (Online, Idle, DND).', {
    usage: '/customize onlinestatus <status>',
    permission: 'Manage Guild',
  }),
];

const np: BotCommand[] = [
  cmd('np add', 'Grant no-prefix access to a user.', { usage: '/np add <user>' }),
  cmd('np remove', 'Remove no-prefix access from a user.', { usage: '/np remove <user>' }),
  cmd('npstats', 'View no-prefix usage statistics.'),
];

export const COMMAND_CATEGORIES: CommandCategory[] = [
  {
    id: 'music',
    label: 'Music',
    description: 'Playback, playlists, Spotify, Last.fm, and the music panel.',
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
    description: 'Antinuke, jail, whitelist, scam, honeypot, and curfew.',
    icon: ShieldAlert,
    commands: security,
  },
  {
    id: 'automod',
    label: 'AutoMod',
    description: 'Automated message filtering and rule enforcement.',
    icon: ShieldAlert,
    commands: automod,
  },
  {
    id: 'utility',
    label: 'Utility',
    description: 'Everyday tools, invites, counters, and reminders.',
    icon: Wrench,
    commands: utility,
  },
  {
    id: 'economy',
    label: 'Economy',
    description: 'Wallet, bank, work, rob, shop, and leaderboards.',
    icon: CircleDollarSign,
    commands: economy,
  },
  {
    id: 'rank',
    label: 'Rank',
    description: 'XP leveling, rank cards, and level roles.',
    icon: Trophy,
    commands: rank,
  },
  {
    id: 'profile',
    label: 'Profile',
    description: 'Per-server user profiles.',
    icon: UserRound,
    commands: profile,
  },
  {
    id: 'greeting',
    label: 'Greeting',
    description: 'Welcome and farewell messages.',
    icon: PartyPopper,
    commands: greeting,
  },
  {
    id: 'custom_roles',
    label: 'Custom Roles',
    description: 'Autorole, reaction roles, buttons, and selects.',
    icon: Users,
    commands: customRoles,
  },
  {
    id: 'feedback',
    label: 'Feedback',
    description: 'Suggestions and bug reports.',
    icon: MessageSquareHeart,
    commands: feedback,
  },
  {
    id: 'social',
    label: 'Social',
    description: 'YouTube, Twitch, Kick, X, and Instagram notifications.',
    icon: Headphones,
    commands: social,
  },
  {
    id: 'fun',
    label: 'Fun',
    description: 'Memes, entertainment, and roleplay actions.',
    icon: Laugh,
    commands: fun,
  },
  {
    id: 'games',
    label: 'Games',
    description: 'Mini-games for your server.',
    icon: Gamepad2,
    commands: games,
  },
  {
    id: 'others',
    label: 'Giveaways',
    description: 'Run and manage giveaways.',
    icon: Gift,
    commands: giveaways,
  },
  {
    id: 'ticket',
    label: 'Tickets',
    description: 'Support ticket panels and controls.',
    icon: Ticket,
    commands: ticket,
  },
  {
    id: 'f1',
    label: 'F1',
    description: 'Formula 1 schedules, results, and predictions.',
    icon: Trophy,
    commands: f1,
  },
  {
    id: 'temp_voice',
    label: 'Temp Voice',
    description: 'Join-to-create voice channels with owner controls.',
    icon: Mic2,
    commands: tempVoice,
  },
  {
    id: 'logger',
    label: 'Logger',
    description: 'Audit logging for server events.',
    icon: ScrollText,
    commands: logger,
  },
  {
    id: 'customize',
    label: 'Customize',
    description: 'Personalize how Aira looks in your server.',
    icon: Sparkles,
    commands: customize,
  },
  {
    id: 'np',
    label: 'No Prefix',
    description: 'Commands that work without a prefix.',
    icon: Terminal,
    commands: np,
  },
];

export const TOTAL_COMMANDS = COMMAND_CATEGORIES.reduce((sum, cat) => sum + cat.commands.length, 0);

export const POPULAR_TAGS = [
  'play',
  'spotify link',
  'music theme',
  'ban',
  'economy daily',
  'rank show',
  'schedule',
  'social youtube subscribe',
  'tempvoice setup',
  'ticket setup',
  'giveaway create',
  'help',
] as const;
