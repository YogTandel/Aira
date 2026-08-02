import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
  index,
  customType,
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/* ── CUSTOM TYPES ────────────────────────────────────────────────────────── */

/**
 * JSON object stored as text in SQLite, auto‑serialized/parsed.
 */
function jsonField<T>() {
  return customType<{ data: T; driverData: string }>({
    dataType() {
      return 'text';
    },
    toDriver(value: T): string {
      return JSON.stringify(value);
    },
    fromDriver(value: string): T {
      return JSON.parse(value) as T;
    },
  });
}

/**
 * String array stored as JSON text in SQLite, auto‑serialized/parsed.
 */
function textArray() {
  return customType<{ data: string[]; driverData: string }>({
    dataType() {
      return 'text';
    },
    toDriver(value: string[]): string {
      return JSON.stringify(value);
    },
    fromDriver(value: string): string[] {
      return JSON.parse(value) as string[];
    },
  });
}

/* ── TABLES ──────────────────────────────────────────────────────────────── */

/**
 * Bot Profile (per server)
 */
export const botProfiles = sqliteTable('bot_profiles', {
  guildId: text('guild_id').primaryKey(),
  botName: text('bot_name'),
  avatarUrl: text('avatar_url'),
  bannerUrl: text('banner_url'),
  createdAt: text('created_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 * Bot Presence (global)
 */
export const botPresence = sqliteTable('bot_presence', {
  id: text('id').primaryKey(),
  onlineStatus: text('online_status').default('online').notNull(),
  activityType: text('activity_type'),
  activityText: text('activity_text'),
  customStatus: text('custom_status'),
  /** Rotating custom status templates (supports {servers}, {users}, {prefix}) */
  statusMessages: textArray()('status_messages'),
  statusRotateEnabled: integer('status_rotate_enabled', { mode: 'boolean' })
    .default(true)
    .notNull(),
  statusRotateMs: integer('status_rotate_ms').default(20_000).notNull(),
  statusIndex: integer('status_index').default(0).notNull(),
  /** Rotating Playing/Watching/Listening/Competing activities */
  activityMessages: textArray()('activity_messages'),
  activityRotateEnabled: integer('activity_rotate_enabled', { mode: 'boolean' })
    .default(true)
    .notNull(),
  activityRotateMs: integer('activity_rotate_ms').default(20_000).notNull(),
  activityIndex: integer('activity_index').default(0).notNull(),
  /** Which rotator is currently shown on Discord: custom | activity */
  presenceMode: text('presence_mode').default('custom').notNull(),
  createdAt: text('created_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 * Guild Prefixes Table
 */
export const guildPrefixes = sqliteTable('guild_prefixes', {
  guildId: text('guild_id').primaryKey(),
  prefix: text('prefix').notNull(),
  createdAt: text('created_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 *  No Prefix Users Table
 */
export const noPrefixUsers = sqliteTable('no_prefix_users', {
  id: text('id').primaryKey(),
  username: text('username').notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  type: text('type').notNull().default('lifetime'),
  expiresAt: text('expires_at'),
  createdAt: text('created_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 * Anti Nuke Table
 */
export const antinuke = sqliteTable('antinuke', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  guildId: text('guild_id').notNull().unique(),
  enabled: integer('enabled', { mode: 'boolean' }).default(false).notNull(),
  logChannelId: text('log_channel_id'),
  createdAt: text('created_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 * Anti Nuke Protections
 */
export const antinukeProtections = sqliteTable(
  'antinuke_protections',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id')
      .notNull()
      .references(() => antinuke.guildId, {
        onDelete: 'cascade',
      }),
    key: text('key').notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
    limit: integer('limit').default(0).notNull(),
    punishment: text('punishment').default('ban').notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildKeyUnique: uniqueIndex('antinuke_protections_guild_key_unique').on(
      table.guildId,
      table.key,
    ),
    guildIndex: index('antinuke_protections_guild_idx').on(table.guildId),
  }),
);

/**
 * Whitelist Table
 */
export const whitelist = sqliteTable(
  'whitelist',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id')
      .notNull()
      .references(() => antinuke.guildId, {
        onDelete: 'cascade',
      }),
    targetId: text('target_id').notNull(),
    type: text('type').notNull(),
    name: text('name'),
    all: integer('all', { mode: 'boolean' }).default(false),
    ban: integer('ban', { mode: 'boolean' }).default(false),
    unban: integer('unban', { mode: 'boolean' }).default(false),
    kick: integer('kick', { mode: 'boolean' }).default(false),
    prune: integer('prune', { mode: 'boolean' }).default(false),
    botAdd: integer('bot_add', { mode: 'boolean' }).default(false),
    channel: integer('channel', { mode: 'boolean' }).default(false),
    role: integer('role', { mode: 'boolean' }).default(false),
    roleMembers: integer('role_members', { mode: 'boolean' }).default(false),
    mention: integer('mention', { mode: 'boolean' }).default(false),
    webhook: integer('webhook', { mode: 'boolean' }).default(false),
    emojiSticker: integer('emoji_sticker', { mode: 'boolean' }).default(false),
    event: integer('event', { mode: 'boolean' }).default(false),
    server: integer('server', { mode: 'boolean' }).default(false),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    uniqueTargetGuild: uniqueIndex('whitelist_guild_target_unique').on(
      table.guildId,
      table.targetId,
    ),
    guildIndex: index('whitelist_guild_idx').on(table.guildId),
    targetIndex: index('whitelist_target_idx').on(table.targetId),
  }),
);

/**
 * Extra Owners Table
 */
export const extraOwners = sqliteTable(
  'extra_owners',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id')
      .notNull()
      .references(() => antinuke.guildId, {
        onDelete: 'cascade',
      }),
    userId: text('user_id').notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    uniqueOwner: uniqueIndex('extraowners_guild_user_unique').on(table.guildId, table.userId),
    guildIndex: index('extraowners_guild_idx').on(table.guildId),
  }),
);

/**
 * Jail Settings Table
 */
export const jailSettings = sqliteTable('jail_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
  jailRoleId: text('jail_role_id'),
  jailChannelId: text('jail_channel_id'),
  logChannelId: text('log_channel_id'),
  createdAt: text('created_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 * Jailed Users Table
 */
export const jailedUsers = sqliteTable(
  'jailed_users',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    jailedBy: text('jailed_by').notNull(),
    reason: text('reason').default('No reason'),
    previousRoles: textArray()('previous_roles').notNull(),
    jailedAt: text('jailed_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    releaseAt: text('release_at'),
    releasedAt: text('released_at'),
    active: integer('active', { mode: 'boolean' }).default(true).notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    uniqueJail: uniqueIndex('jailed_users_guild_user_unique').on(table.guildId, table.userId),
    guildIndex: index('jailed_users_guild_idx').on(table.guildId),
    userIndex: index('jailed_users_user_idx').on(table.userId),
    activeIndex: index('jailed_users_active_idx').on(table.guildId, table.active),
  }),
);

/**
 * Jail Logs Table
 */
export const jailLogs = sqliteTable(
  'jail_logs',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    action: text('action').notNull(),
    moderatorId: text('moderator_id').notNull(),
    reason: text('reason'),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIndex: index('jail_logs_guild_idx').on(table.guildId),
  }),
);

/**
 * Automod Settings Table
 */
export const automodSettings = sqliteTable(
  'automod_settings',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    discordRuleId: text('discord_rule_id'),
    name: text('name').notNull(),
    eventType: text('event_type').default('message_send'),
    triggerType: text('trigger_type').notNull(),
    triggerMetadata: jsonField<{
      keyword_filter?: string[];
      regex_patterns?: string[];
      presets?: number[];
      mention_total_limit?: number;
    }>()('trigger_metadata'),
    actions: jsonField<
      {
        type: 'block_message' | 'send_alert' | 'timeout';
        metadata?: {
          channel_id?: string;
          duration_seconds?: number;
        };
      }[]
    >()('actions'),
    exemptRoles: textArray()('exempt_roles').default([]),
    exemptChannels: textArray()('exempt_channels').default([]),
    enabled: integer('enabled', { mode: 'boolean' }).default(true),
    punishment: text('punishment').default('warn'),
    timeoutDuration: text('timeout_duration'),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIndex: index('automod_settings_guild_idx').on(table.guildId),
    discordRuleUnique: uniqueIndex('automod_settings_discord_rule_unique').on(
      table.guildId,
      table.discordRuleId,
    ),
    enabledIndex: index('automod_settings_enabled_idx').on(table.guildId, table.enabled),
  }),
);

/**
 * Automod Whitelist Table
 */
export const automodWhitelist = sqliteTable(
  'automod_whitelist',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    type: text('type').notNull(),
    targetId: text('target_id').notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    uniqueTarget: uniqueIndex('automod_wl_guild_type_target_unique').on(
      table.guildId,
      table.type,
      table.targetId,
    ),
    guildIndex: index('automod_wl_guild_idx').on(table.guildId),
    targetIndex: index('automod_wl_target_idx').on(table.targetId),
  }),
);

/**
 * Automod Logs Table
 */
export const automodLogs = sqliteTable(
  'automod_logs',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    ruleId: text('rule_id').references(() => automodSettings.id),
    rule: text('rule'),
    action: text('action').notNull(),
    triggerType: text('trigger_type'),
    content: text('content'),
    moderatorId: text('moderator_id'),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIndex: index('automod_logs_guild_idx').on(table.guildId),
    userIndex: index('automod_logs_user_idx').on(table.userId),
    actionIndex: index('automod_logs_action_idx').on(table.action),
    ruleIndex: index('automod_logs_rule_idx').on(table.ruleId),
  }),
);

/**
 * Per-server music settings (musicard theme, etc.)
 */
export const musicSettings = sqliteTable('music_settings', {
  guildId: text('guild_id').primaryKey(),
  theme: text('theme').default('melt').notNull(),
  mode: text('mode').default('dark').notNull(),
  panelChannelId: text('panel_channel_id'),
  panelMessageId: text('panel_message_id'),
  panelMessageIds: text('panel_message_ids'),
  panelMode: text('panel_mode').default('standard').notNull(),
  stay247: integer('stay247').default(0).notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const musicFavorites = sqliteTable(
  'music_favorites',
  {
    userId: text('user_id').notNull(),
    trackUri: text('track_uri').notNull(),
    title: text('title').notNull(),
    author: text('author').notNull(),
    artworkUrl: text('artwork_url'),
    addedAt: text('added_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    pk: uniqueIndex('music_favorites_user_track').on(table.userId, table.trackUri),
    userIdx: index('music_favorites_user_idx').on(table.userId),
  }),
);

/**
 * User-created music playlists (per Discord user, global across servers).
 */
export const musicPlaylists = sqliteTable(
  'music_playlists',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull(),
    name: text('name').notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    userNameIdx: uniqueIndex('music_playlists_user_name').on(table.userId, table.name),
    userIdx: index('music_playlists_user_idx').on(table.userId),
  }),
);

export const musicPlaylistTracks = sqliteTable(
  'music_playlist_tracks',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    playlistId: text('playlist_id').notNull(),
    position: integer('position').notNull(),
    trackUri: text('track_uri').notNull(),
    title: text('title').notNull(),
    author: text('author').notNull(),
    artworkUrl: text('artwork_url'),
    addedAt: text('added_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    playlistIdx: index('music_playlist_tracks_playlist_idx').on(table.playlistId),
    playlistUriIdx: uniqueIndex('music_playlist_tracks_playlist_uri').on(
      table.playlistId,
      table.trackUri,
    ),
  }),
);

/** Discord user ↔ Spotify OAuth link (refreshable user tokens). */
export const spotifyLinks = sqliteTable('spotify_links', {
  userId: text('user_id').primaryKey(),
  spotifyUserId: text('spotify_user_id').notNull(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  accessToken: text('access_token').notNull(),
  refreshToken: text('refresh_token').notNull(),
  expiresAt: text('expires_at').notNull(),
  scope: text('scope'),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/** Discord user ↔ Last.fm account link (scrobbling). */
export const lastfmLinks = sqliteTable('lastfm_links', {
  userId: text('user_id').primaryKey(),
  username: text('username').notNull(),
  sessionKey: text('session_key').notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
  connectedAt: text('connected_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const tempvoiceSettings = sqliteTable('tempvoice_settings', {
  guildId: text('guild_id').primaryKey(),
  creatorChannelId: text('creator_channel_id'),
  categoryId: text('category_id'),
  panelChannelId: text('panel_channel_id'),
  nameTemplate: text('name_template').default("{owner}'s Channel").notNull(),
  defaultLimit: integer('default_limit').default(0).notNull(),
  defaultPrivacy: text('default_privacy').default('public').notNull(),
  defaultBitrate: integer('default_bitrate').default(64000).notNull(),
  position: text('position').default('bottom').notNull(),
  interfaceEnabled: integer('interface_enabled', { mode: 'boolean' }).default(true).notNull(),
  greetingText: text('greeting_text'),
  featureFlags: text('feature_flags'),
  logChannelId: text('log_channel_id'),
  accessRoleIds: text('access_role_ids'),
  permissionSync: text('permission_sync').default('category').notNull(),
  ownerPermissions: text('owner_permissions'),
  restoreSettings: integer('restore_settings', { mode: 'boolean' }).default(false).notNull(),
  censorNames: integer('censor_names', { mode: 'boolean' }).default(false).notNull(),
  voiceRoleId: text('voice_role_id'),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const tempvoiceSessions = sqliteTable(
  'tempvoice_sessions',
  {
    channelId: text('channel_id').primaryKey(),
    guildId: text('guild_id').notNull(),
    ownerId: text('owner_id').notNull(),
    privacy: text('privacy').default('public').notNull(),
    userLimit: integer('user_limit').default(0).notNull(),
    region: text('region'),
    bitrate: integer('bitrate'),
    trustedUserIds: text('trusted_user_ids'),
    blockedUserIds: text('blocked_user_ids'),
    password: text('password'),
    waitingRoomChannelId: text('waiting_room_channel_id'),
    threadId: text('thread_id'),
    interfaceMessageId: text('interface_message_id'),
    claimable: integer('claimable', { mode: 'boolean' }).default(false).notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIdx: index('tempvoice_sessions_guild_idx').on(table.guildId),
    ownerIdx: index('tempvoice_sessions_owner_idx').on(table.ownerId),
  }),
);

export const loggerSettings = sqliteTable('logger_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).default(false).notNull(),
  categoryId: text('category_id'),
  moderationChannelId: text('moderation_channel_id'),
  messageDeleteChannelId: text('message_delete_channel_id'),
  messageEditChannelId: text('message_edit_channel_id'),
  voiceChannelId: text('voice_channel_id'),
  memberChannelId: text('member_channel_id'),
  joinChannelId: text('join_channel_id'),
  leaveChannelId: text('leave_channel_id'),
  serverChannelId: text('server_channel_id'),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const f1PredictionRounds = sqliteTable(
  'f1_prediction_rounds',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    season: text('season').notNull(),
    round: text('round').notNull(),
    raceName: text('race_name').notNull(),
    status: text('status').notNull().default('open'),
    openedBy: text('opened_by'),
    openedAt: text('opened_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    closedAt: text('closed_at'),
    scoredAt: text('scored_at'),
  },
  (table) => ({
    guildSeasonRound: uniqueIndex('f1_rounds_guild_season_round').on(
      table.guildId,
      table.season,
      table.round,
    ),
    guildIdx: index('f1_rounds_guild_idx').on(table.guildId),
  }),
);

export const f1Predictions = sqliteTable(
  'f1_predictions',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    season: text('season').notNull(),
    round: text('round').notNull(),
    userId: text('user_id').notNull(),
    p1: text('p1').notNull(),
    p2: text('p2').notNull(),
    p3: text('p3').notNull(),
    superHit: text('super_hit').notNull(),
    superFlop: text('super_flop').notNull(),
    wild: text('wild').notNull(),
    p1DriverId: text('p1_driver_id'),
    p2DriverId: text('p2_driver_id'),
    p3DriverId: text('p3_driver_id'),
    superHitDriverId: text('super_hit_driver_id'),
    superFlopDriverId: text('super_flop_driver_id'),
    wildDriverId: text('wild_driver_id'),
    points: integer('points').default(0).notNull(),
    breakdown: text('breakdown'),
    submittedAt: text('submitted_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    scoredAt: text('scored_at'),
  },
  (table) => ({
    uniquePick: uniqueIndex('f1_predictions_guild_round_user').on(
      table.guildId,
      table.season,
      table.round,
      table.userId,
    ),
    guildIdx: index('f1_predictions_guild_idx').on(table.guildId),
  }),
);

export const f1PredictionTotals = sqliteTable(
  'f1_prediction_totals',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    season: text('season').notNull(),
    totalPoints: integer('total_points').default(0).notNull(),
    racesScored: integer('races_scored').default(0).notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    uniqueTotal: uniqueIndex('f1_totals_guild_user_season').on(
      table.guildId,
      table.userId,
      table.season,
    ),
  }),
);

export const ticketPanels = sqliteTable(
  'ticket_panels',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    /** Unique-ish display name for delete/resend pickers */
    name: text('name'),
    panelType: text('panel_type').notNull(),
    /** channel = new text channel, thread = thread under panel channel */
    openMode: text('open_mode').default('channel').notNull(),
    channelId: text('channel_id'),
    messageId: text('message_id'),
    ticketCategoryId: text('ticket_category_id'),
    transcriptChannelId: text('transcript_channel_id'),
    logChannelId: text('log_channel_id'),
    supportRoleIds: text('support_role_ids'),
    title: text('title'),
    description: text('description'),
    panelImageUrl: text('panel_image_url'),
    systemMessage: text('system_message'),
    createdBy: text('created_by'),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIdx: index('ticket_panels_guild_idx').on(table.guildId),
  }),
);

export const ticketPanelItems = sqliteTable(
  'ticket_panel_items',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    panelId: text('panel_id').notNull(),
    label: text('label').notNull(),
    emoji: text('emoji'),
    description: text('description'),
    categoryName: text('category_name').notNull(),
    customMessage: text('custom_message'),
    imageUrl: text('image_url'),
    position: integer('position').notNull().default(0),
  },
  (table) => ({
    panelIdx: index('ticket_panel_items_panel_idx').on(table.panelId),
  }),
);

export const ticketGuildSettings = sqliteTable('ticket_guild_settings', {
  guildId: text('guild_id').primaryKey(),
  namingFormat: text('naming_format').default('ticket-{number}').notNull(),
  ticketCounter: integer('ticket_counter').default(0).notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const tickets = sqliteTable(
  'tickets',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    channelId: text('channel_id').notNull(),
    openerId: text('opener_id').notNull(),
    categoryName: text('category_name').notNull(),
    panelId: text('panel_id'),
    status: text('status').notNull().default('open'),
    openedAt: text('opened_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    closedAt: text('closed_at'),
    closedBy: text('closed_by'),
  },
  (table) => ({
    channelUnique: uniqueIndex('tickets_channel_unique').on(table.channelId),
    guildIdx: index('tickets_guild_idx').on(table.guildId),
    openerIdx: index('tickets_opener_idx').on(table.openerId),
  }),
);

export const ticketStaffStats = sqliteTable(
  'ticket_staff_stats',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    ticketsClosed: integer('tickets_closed').default(0).notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    uniqueStaff: uniqueIndex('ticket_staff_guild_user').on(table.guildId, table.userId),
  }),
);

/* ── SOCIAL EMBED + NOTIFY ───────────────────────────────────────────────── */

export type SocialNotifyEvents = {
  live?: boolean;
  premiere?: boolean;
  upload?: boolean;
  short?: boolean;
  post?: boolean;
  tweet?: boolean;
};

/** Per-subscription settings for Twitch/Kick live stream alerts (DinkDonk-style). */
export type SocialStreamSettings = {
  pingRoleId?: string;
  liveMessage?: string;
  offlineMessage?: string;
  /** Instagram / content post alerts */
  postMessage?: string;
  cleanup?: boolean;
};

/** Cached stream state for title/game change detection and offline embeds. */
export type SocialStreamSnapshot = {
  title: string;
  game?: string;
  thumbnailUrl?: string;
  viewerCount?: number;
  startedAt?: string;
  broadcasterId?: string;
  displayName?: string;
  login?: string;
  profileImageUrl?: string;
  offlineBannerUrl?: string;
  vodId?: string;
  vodUrl?: string;
  vodThumbnailUrl?: string;
  vodDuration?: string;
  /** YouTube: distinguish live stream vs premiere broadcast */
  broadcastKind?: 'live' | 'premiere';
};

export const socialEmbedSettings = sqliteTable('social_embed_settings', {
  guildId: text('guild_id').primaryKey(),
  embedEnabled: integer('embed_enabled', { mode: 'boolean' }).default(true).notNull(),
  suppressOriginal: integer('suppress_original', { mode: 'boolean' }).default(true).notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const socialNotifySubscriptions = sqliteTable(
  'social_notify_subscriptions',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    channelId: text('channel_id').notNull(),
    platform: text('platform').notNull(),
    target: text('target').notNull(),
    platformId: text('platform_id'),
    displayName: text('display_name'),
    avatarUrl: text('avatar_url'),
    events: jsonField<SocialNotifyEvents>()('events').notNull(),
    lastSeenId: text('last_seen_id'),
    lastLive: integer('last_live', { mode: 'boolean' }).default(false).notNull(),
    streamSettings: jsonField<SocialStreamSettings>()('stream_settings'),
    activeMessageId: text('active_message_id'),
    activeStreamId: text('active_stream_id'),
    activeStreamStartedAt: text('active_stream_started_at'),
    streamSnapshot: jsonField<SocialStreamSnapshot>()('stream_snapshot'),
    enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
    createdBy: text('created_by'),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    uniqueSub: uniqueIndex('social_notify_guild_platform_target_channel').on(
      table.guildId,
      table.platform,
      table.target,
      table.channelId,
    ),
    guildIdx: index('social_notify_guild_idx').on(table.guildId),
  }),
);

export const greetingSettings = sqliteTable('greeting_settings', {
  guildId: text('guild_id').primaryKey(),
  welcomeEnabled: integer('welcome_enabled', { mode: 'boolean' }).default(false).notNull(),
  welcomeChannelId: text('welcome_channel_id'),
  welcomeType: text('welcome_type').default('simple').notNull(),
  welcomeContent: text('welcome_content'),
  welcomeAutoDelete: integer('welcome_auto_delete').default(0).notNull(),
  welcomeTitle: text('welcome_title'),
  welcomeDescription: text('welcome_description'),
  welcomeColor: text('welcome_color'),
  welcomeThumbnail: text('welcome_thumbnail'),
  welcomeImage: text('welcome_image'),
  welcomeFooter: text('welcome_footer'),
  farewellEnabled: integer('farewell_enabled', { mode: 'boolean' }).default(false).notNull(),
  farewellChannelId: text('farewell_channel_id'),
  farewellType: text('farewell_type').default('simple').notNull(),
  farewellContent: text('farewell_content'),
  farewellAutoDelete: integer('farewell_auto_delete').default(0).notNull(),
  farewellTitle: text('farewell_title'),
  farewellDescription: text('farewell_description'),
  farewellColor: text('farewell_color'),
  farewellThumbnail: text('farewell_thumbnail'),
  farewellImage: text('farewell_image'),
  farewellFooter: text('farewell_footer'),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 * Scam image shield settings (per guild)
 */
/**
 * Curfew (ihrz "Night Mode") — schedules temporary Administrator removal
 */
export const curfewSettings = sqliteTable('curfew_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).default(false).notNull(),
  notifyOwner: integer('notify_owner', { mode: 'boolean' }).default(true).notNull(),
  derankBots: integer('derank_bots', { mode: 'boolean' }).default(false).notNull(),
  startHour: integer('start_hour').default(21).notNull(),
  startMinute: integer('start_minute').default(0).notNull(),
  endHour: integer('end_hour').default(9).notNull(),
  endMinute: integer('end_minute').default(0).notNull(),
  lastState: text('last_state').default('ended').notNull(), // started | ended
  changedRoleIds: text('changed_role_ids').default('[]').notNull(), // JSON string[]
  createdAt: text('created_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 * Honeypot trap-channel protection settings
 */
export const honeypotSettings = sqliteTable('honeypot_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).default(false).notNull(),
  channelId: text('channel_id'),
  logChannelId: text('log_channel_id'),
  /** softban | ban | disabled (legacy kick→softban, none→disabled) */
  action: text('action').default('softban').notNull(),
  messageId: text('message_id'),
  lastTriggeredAt: integer('last_triggered_at').default(0).notNull(),
  triggerCount: integer('trigger_count').default(0).notNull(),
  createdAt: text('created_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const scamShieldSettings = sqliteTable('scam_shield_settings', {
  guildId: text('guild_id').primaryKey(),
  logChannelId: text('log_channel_id'),
  action: text('action').default('softban').notNull(), // softban | timeout
  flagging: text('flagging').default('hash_ocr').notNull(), // hash_ocr | hash_only
  timeoutMs: integer('timeout_ms').default(600_000).notNull(), // 10 minutes
  hashDistance: integer('hash_distance').default(12).notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

/**
 * Known scam image perceptual hashes
 */
export const scamImageHashes = sqliteTable(
  'scam_image_hashes',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id'), // null = global seed
    phash: text('phash').notNull(),
    label: text('label'),
    source: text('source').default('seed').notNull(), // seed | ocr_auto
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIndex: index('scam_image_hashes_guild_idx').on(table.guildId),
    phashIndex: index('scam_image_hashes_phash_idx').on(table.phash),
  }),
);

/**
 * Scam shield hit audit log
 */
export const scamShieldHits = sqliteTable(
  'scam_shield_hits',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    messageId: text('message_id'),
    channelId: text('channel_id'),
    userId: text('user_id').notNull(),
    reason: text('reason').notNull(), // phash | ocr
    detail: text('detail'),
    actionTaken: text('action_taken').notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIndex: index('scam_shield_hits_guild_idx').on(table.guildId),
  }),
);

/**
 * PunishPub — anti-advertisement flag threshold + punishment (ihrz)
 */
export const punishPubSettings = sqliteTable('punish_pub_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).default(false).notNull(),
  amountMax: integer('amount_max').default(3).notNull(),
  punishment: text('punishment').default('mute').notNull(), // ban | kick | mute
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const punishPubFlags = sqliteTable(
  'punish_pub_flags',
  {
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    flags: integer('flags').default(0).notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    pk: uniqueIndex('punish_pub_flags_guild_user').on(table.guildId, table.userId),
    guildIndex: index('punish_pub_flags_guild_idx').on(table.guildId),
  }),
);

/* ── COMMUNITY ENGAGEMENT ─────────────────────────────────────────────────── */

export type GiveawayRequirementType = 'none' | 'invites' | 'roles';

export const giveaways = sqliteTable(
  'giveaways',
  {
    messageId: text('message_id').primaryKey(),
    guildId: text('guild_id').notNull(),
    channelId: text('channel_id').notNull(),
    prize: text('prize').notNull(),
    hostedBy: text('hosted_by').notNull(),
    winnerCount: integer('winner_count').notNull(),
    entries: textArray()('entries').notNull(),
    winners: textArray()('winners'),
    ended: integer('ended', { mode: 'boolean' }).default(false).notNull(),
    expiresAt: text('expires_at').notNull(),
    embedImageUrl: text('embed_image_url'),
    requirementType: text('requirement_type').default('none').notNull(),
    requirementValue: text('requirement_value'),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIdx: index('giveaways_guild_idx').on(table.guildId),
    expiresIdx: index('giveaways_expires_idx').on(table.expiresAt),
  }),
);

/**
 * Reminders (ihrz "Schedule") — per-user reminders delivered via DM
 */
export const reminders = sqliteTable(
  'reminders',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    guildId: text('guild_id'),
    title: text('title').notNull(),
    description: text('description').notNull(),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    userIdx: index('reminders_user_idx').on(table.userId),
    expiresIdx: index('reminders_expires_idx').on(table.expiresAt),
  }),
);

export const suggestionSettings = sqliteTable('suggestion_settings', {
  guildId: text('guild_id').primaryKey(),
  channelId: text('channel_id'),
  enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const suggestions = sqliteTable(
  'suggestions',
  {
    id: text('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    authorId: text('author_id').notNull(),
    messageId: text('message_id').notNull(),
    threadId: text('thread_id'),
    replied: integer('replied', { mode: 'boolean' }).default(false).notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildIdx: index('suggestions_guild_idx').on(table.guildId),
    messageIdx: uniqueIndex('suggestions_message_idx').on(table.messageId),
  }),
);

export const reactionRoles = sqliteTable(
  'reaction_roles',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    messageId: text('message_id').notNull(),
    roleId: text('role_id').notNull(),
    type: text('type').notNull(), // reaction | button
    emojiKey: text('emoji_key').notNull(),
    emojiName: text('emoji_name'),
    enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    messageIdx: index('reaction_roles_message_idx').on(table.messageId),
    uniqueMapping: uniqueIndex('reaction_roles_unique').on(
      table.messageId,
      table.type,
      table.emojiKey,
    ),
  }),
);

export const roleSelectPanels = sqliteTable(
  'role_select_panels',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    messageId: text('message_id').notNull(),
    roleId: text('role_id').notNull(),
    label: text('label').notNull(),
    description: text('description'),
    emoji: text('emoji'),
    position: integer('position').default(0).notNull(),
    placeholder: text('placeholder'),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    messageIdx: index('role_select_panels_message_idx').on(table.messageId),
    uniqueRole: uniqueIndex('role_select_panels_unique').on(table.messageId, table.roleId),
  }),
);

export const autoroleSettings = sqliteTable('autorole_settings', {
  guildId: text('guild_id').primaryKey(),
  roleIds: textArray()('role_ids').notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const inviteStats = sqliteTable(
  'invite_stats',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    regular: integer('regular').default(0).notNull(),
    bonus: integer('bonus').default(0).notNull(),
    leaves: integer('leaves').default(0).notNull(),
    invitedBy: text('invited_by'),
    inviteCode: text('invite_code'),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildUserUnique: uniqueIndex('invite_stats_guild_user').on(table.guildId, table.userId),
    guildIdx: index('invite_stats_guild_idx').on(table.guildId),
  }),
);

export type MemberCounterType =
  | 'member'
  | 'bot'
  | 'boost'
  | 'role'
  | 'channel'
  | 'voice'
  | 'online';

export const memberCounters = sqliteTable(
  'member_counters',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    channelId: text('channel_id').notNull(),
    template: text('template').notNull(),
    counterType: text('counter_type').notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildChannelUnique: uniqueIndex('member_counters_guild_channel').on(
      table.guildId,
      table.channelId,
    ),
    guildIdx: index('member_counters_guild_idx').on(table.guildId),
  }),
);

export const economyGuildSettings = sqliteTable('economy_guild_settings', {
  guildId: text('guild_id').primaryKey(),
  disabled: integer('disabled', { mode: 'boolean' }).default(false).notNull(),
  dailyAmount: integer('daily_amount').default(500).notNull(),
  dailyCooldownMs: integer('daily_cooldown_ms').default(86_400_000).notNull(),
  weeklyAmount: integer('weekly_amount').default(1000).notNull(),
  weeklyCooldownMs: integer('weekly_cooldown_ms').default(604_800_000).notNull(),
  monthlyAmount: integer('monthly_amount').default(5000).notNull(),
  monthlyCooldownMs: integer('monthly_cooldown_ms').default(2_592_000_000).notNull(),
  workCooldownMs: integer('work_cooldown_ms').default(3_600_000).notNull(),
  robCooldownMs: integer('rob_cooldown_ms').default(3_000_000).notNull(),
  logChannelId: text('log_channel_id'),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const economyUsers = sqliteTable(
  'economy_users',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    money: integer('money').default(0).notNull(),
    bank: integer('bank').default(0).notNull(),
    lastDaily: text('last_daily'),
    lastWeekly: text('last_weekly'),
    lastMonthly: text('last_monthly'),
    lastWork: text('last_work'),
    lastRob: text('last_rob'),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildUserUnique: uniqueIndex('economy_users_guild_user').on(table.guildId, table.userId),
    guildIdx: index('economy_users_guild_idx').on(table.guildId),
  }),
);

export const economyShopRoles = sqliteTable(
  'economy_shop_roles',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    roleId: text('role_id').notNull(),
    price: integer('price').notNull(),
    boost: integer('boost').default(1).notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildRoleUnique: uniqueIndex('economy_shop_roles_guild_role').on(table.guildId, table.roleId),
    guildIdx: index('economy_shop_roles_guild_idx').on(table.guildId),
  }),
);

export const economyOwnedRoles = sqliteTable(
  'economy_owned_roles',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    roleId: text('role_id').notNull(),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildUserRoleUnique: uniqueIndex('economy_owned_roles_guild_user_role').on(
      table.guildId,
      table.userId,
      table.roleId,
    ),
    guildUserIdx: index('economy_owned_roles_guild_user_idx').on(table.guildId, table.userId),
  }),
);

export const userProfiles = sqliteTable(
  'user_profiles',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    age: integer('age'),
    description: text('description'),
    gender: text('gender'),
    pronoun: text('pronoun'),
    birthdayDay: integer('birthday_day'),
    birthdayMonth: integer('birthday_month'),
    birthdayYear: integer('birthday_year'),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildUserUnique: uniqueIndex('user_profiles_guild_user').on(table.guildId, table.userId),
    guildIdx: index('user_profiles_guild_idx').on(table.guildId),
  }),
);

export const rankGuildSettings = sqliteTable('rank_guild_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
  announceEnabled: integer('announce_enabled', { mode: 'boolean' }).default(true).notNull(),
  announceChannelId: text('announce_channel_id'),
  message: text('message'),
  ignoreChannels: textArray()('ignore_channels').default([]),
  levelRoles: jsonField<Record<string, string>>()('level_roles').default({}),
  xpCooldownMs: integer('xp_cooldown_ms').default(60_000).notNull(),
  updatedAt: text('updated_at')
    .default(sql`(CURRENT_TIMESTAMP)`)
    .notNull(),
});

export const rankUsers = sqliteTable(
  'rank_users',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    xp: integer('xp').default(0).notNull(),
    xpTotal: integer('xp_total').default(0).notNull(),
    level: integer('level').default(1).notNull(),
    lastXpAt: text('last_xp_at'),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    guildUserUnique: uniqueIndex('rank_users_guild_user').on(table.guildId, table.userId),
    guildIdx: index('rank_users_guild_idx').on(table.guildId),
  }),
);

/** GitHub → Discord watches (ghook-style public Events API polling). */
export type GithubWatchKind = 'repo' | 'org' | 'user';

export const githubWatches = sqliteTable(
  'github_watches',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    guildId: text('guild_id').notNull(),
    channelId: text('channel_id').notNull(),
    kind: text('kind').notNull(),
    target: text('target').notNull(),
    /** Optional event allow-list (push, release, …). null = all supported. */
    events: jsonField<string[] | null>()('events'),
    /** Recently seen GitHub event ids (seeded on first poll to avoid backlog spam). */
    seenIds: jsonField<string[]>()('seen_ids').notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).default(true).notNull(),
    createdBy: text('created_by'),
    createdAt: text('created_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
    updatedAt: text('updated_at')
      .default(sql`(CURRENT_TIMESTAMP)`)
      .notNull(),
  },
  (table) => ({
    uniqueWatch: uniqueIndex('github_watches_guild_kind_target_channel').on(
      table.guildId,
      table.kind,
      table.target,
      table.channelId,
    ),
    guildIdx: index('github_watches_guild_idx').on(table.guildId),
  }),
);
