import type { Client } from '@libsql/client';

import { logger } from '@/utils/logger';

type ColumnMigration = {
  table: string;
  column: string;
  sql: string;
};

const TABLE_MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS f1_prediction_rounds (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    season TEXT NOT NULL,
    round TEXT NOT NULL,
    race_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    opened_by TEXT,
    opened_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    closed_at TEXT,
    scored_at TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS f1_rounds_guild_season_round ON f1_prediction_rounds (guild_id, season, round)`,
  `CREATE INDEX IF NOT EXISTS f1_rounds_guild_idx ON f1_prediction_rounds (guild_id)`,
  `CREATE TABLE IF NOT EXISTS f1_predictions (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    season TEXT NOT NULL,
    round TEXT NOT NULL,
    user_id TEXT NOT NULL,
    p1 TEXT NOT NULL,
    p2 TEXT NOT NULL,
    p3 TEXT NOT NULL,
    super_hit TEXT NOT NULL,
    super_flop TEXT NOT NULL,
    wild TEXT NOT NULL,
    p1_driver_id TEXT,
    p2_driver_id TEXT,
    p3_driver_id TEXT,
    super_hit_driver_id TEXT,
    super_flop_driver_id TEXT,
    wild_driver_id TEXT,
    points INTEGER NOT NULL DEFAULT 0,
    breakdown TEXT,
    submitted_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    scored_at TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS f1_predictions_guild_round_user ON f1_predictions (guild_id, season, round, user_id)`,
  `CREATE INDEX IF NOT EXISTS f1_predictions_guild_idx ON f1_predictions (guild_id)`,
  `CREATE TABLE IF NOT EXISTS f1_prediction_totals (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    season TEXT NOT NULL,
    total_points INTEGER NOT NULL DEFAULT 0,
    races_scored INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS f1_totals_guild_user_season ON f1_prediction_totals (guild_id, user_id, season)`,
  `CREATE TABLE IF NOT EXISTS ticket_panels (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    panel_type TEXT NOT NULL,
    channel_id TEXT,
    message_id TEXT,
    title TEXT,
    description TEXT,
    created_by TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE INDEX IF NOT EXISTS ticket_panels_guild_idx ON ticket_panels (guild_id)`,
  `CREATE TABLE IF NOT EXISTS logger_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 0,
    category_id TEXT,
    moderation_channel_id TEXT,
    message_delete_channel_id TEXT,
    message_edit_channel_id TEXT,
    voice_channel_id TEXT,
    member_channel_id TEXT,
    join_channel_id TEXT,
    leave_channel_id TEXT,
    server_channel_id TEXT,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS ticket_panel_items (
    id TEXT PRIMARY KEY,
    panel_id TEXT NOT NULL,
    label TEXT NOT NULL,
    emoji TEXT,
    description TEXT,
    category_name TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS ticket_panel_items_panel_idx ON ticket_panel_items (panel_id)`,
  `CREATE TABLE IF NOT EXISTS ticket_guild_settings (
    guild_id TEXT PRIMARY KEY,
    naming_format TEXT NOT NULL DEFAULT 'ticket-{number}',
    ticket_counter INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    opener_id TEXT NOT NULL,
    category_name TEXT NOT NULL,
    panel_id TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    opened_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    closed_at TEXT,
    closed_by TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS tickets_channel_unique ON tickets (channel_id)`,
  `CREATE INDEX IF NOT EXISTS tickets_guild_idx ON tickets (guild_id)`,
  `CREATE INDEX IF NOT EXISTS tickets_opener_idx ON tickets (opener_id)`,
  `CREATE TABLE IF NOT EXISTS ticket_staff_stats (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    tickets_closed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ticket_staff_guild_user ON ticket_staff_stats (guild_id, user_id)`,
  `CREATE TABLE IF NOT EXISTS social_embed_settings (
    guild_id TEXT PRIMARY KEY,
    embed_enabled INTEGER NOT NULL DEFAULT 1,
    suppress_original INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS social_notify_subscriptions (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    platform TEXT NOT NULL,
    target TEXT NOT NULL,
    events TEXT NOT NULL,
    last_seen_id TEXT,
    last_live INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_by TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS social_notify_guild_platform_target_channel ON social_notify_subscriptions (guild_id, platform, target, channel_id)`,
  `CREATE INDEX IF NOT EXISTS social_notify_guild_idx ON social_notify_subscriptions (guild_id)`,
  `CREATE TABLE IF NOT EXISTS spotify_links (
    user_id TEXT PRIMARY KEY,
    spotify_user_id TEXT NOT NULL,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    scope TEXT,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS lastfm_links (
    user_id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    session_key TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    connected_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS greeting_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    welcome_enabled INTEGER NOT NULL DEFAULT 0,
    welcome_channel_id TEXT,
    welcome_type TEXT NOT NULL DEFAULT 'simple',
    welcome_content TEXT,
    welcome_auto_delete INTEGER NOT NULL DEFAULT 0,
    welcome_title TEXT,
    welcome_description TEXT,
    welcome_color TEXT,
    welcome_thumbnail TEXT,
    welcome_image TEXT,
    welcome_footer TEXT,
    farewell_enabled INTEGER NOT NULL DEFAULT 0,
    farewell_channel_id TEXT,
    farewell_type TEXT NOT NULL DEFAULT 'simple',
    farewell_content TEXT,
    farewell_auto_delete INTEGER NOT NULL DEFAULT 0,
    farewell_title TEXT,
    farewell_description TEXT,
    farewell_color TEXT,
    farewell_thumbnail TEXT,
    farewell_image TEXT,
    farewell_footer TEXT,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS curfew_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 0,
    notify_owner INTEGER NOT NULL DEFAULT 1,
    derank_bots INTEGER NOT NULL DEFAULT 0,
    start_hour INTEGER NOT NULL DEFAULT 21,
    start_minute INTEGER NOT NULL DEFAULT 0,
    end_hour INTEGER NOT NULL DEFAULT 9,
    end_minute INTEGER NOT NULL DEFAULT 0,
    last_state TEXT NOT NULL DEFAULT 'ended',
    changed_role_ids TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS honeypot_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 0,
    channel_id TEXT,
    log_channel_id TEXT,
    action TEXT NOT NULL DEFAULT 'softban',
    message_id TEXT,
    last_triggered_at INTEGER NOT NULL DEFAULT 0,
    trigger_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS scam_shield_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    log_channel_id TEXT,
    action TEXT NOT NULL DEFAULT 'softban',
    flagging TEXT NOT NULL DEFAULT 'hash_ocr',
    timeout_ms INTEGER NOT NULL DEFAULT 600000,
    hash_distance INTEGER NOT NULL DEFAULT 12,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS scam_image_hashes (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT,
    phash TEXT NOT NULL,
    label TEXT,
    source TEXT NOT NULL DEFAULT 'seed',
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE INDEX IF NOT EXISTS scam_image_hashes_guild_idx ON scam_image_hashes (guild_id)`,
  `CREATE INDEX IF NOT EXISTS scam_image_hashes_phash_idx ON scam_image_hashes (phash)`,
  `CREATE TABLE IF NOT EXISTS scam_shield_hits (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    message_id TEXT,
    channel_id TEXT,
    user_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    detail TEXT,
    action_taken TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE INDEX IF NOT EXISTS scam_shield_hits_guild_idx ON scam_shield_hits (guild_id)`,
  `CREATE TABLE IF NOT EXISTS punish_pub_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 0,
    amount_max INTEGER NOT NULL DEFAULT 3,
    punishment TEXT NOT NULL DEFAULT 'mute',
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS punish_pub_flags (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    flags INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS punish_pub_flags_guild_user ON punish_pub_flags (guild_id, user_id)`,
  `CREATE INDEX IF NOT EXISTS punish_pub_flags_guild_idx ON punish_pub_flags (guild_id)`,
  `CREATE TABLE IF NOT EXISTS giveaways (
    message_id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    prize TEXT NOT NULL,
    hosted_by TEXT NOT NULL,
    winner_count INTEGER NOT NULL,
    entries TEXT NOT NULL DEFAULT '[]',
    winners TEXT,
    ended INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT NOT NULL,
    embed_image_url TEXT,
    requirement_type TEXT NOT NULL DEFAULT 'none',
    requirement_value TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE INDEX IF NOT EXISTS giveaways_guild_idx ON giveaways (guild_id)`,
  `CREATE INDEX IF NOT EXISTS giveaways_expires_idx ON giveaways (expires_at)`,
  `CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    guild_id TEXT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE INDEX IF NOT EXISTS reminders_user_idx ON reminders (user_id)`,
  `CREATE INDEX IF NOT EXISTS reminders_expires_idx ON reminders (expires_at)`,
  `CREATE TABLE IF NOT EXISTS suggestion_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    channel_id TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS suggestions (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    message_id TEXT NOT NULL,
    thread_id TEXT,
    replied INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS suggestions_message_idx ON suggestions (message_id)`,
  `CREATE INDEX IF NOT EXISTS suggestions_guild_idx ON suggestions (guild_id)`,
  `CREATE TABLE IF NOT EXISTS reaction_roles (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    message_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    type TEXT NOT NULL,
    emoji_key TEXT NOT NULL,
    emoji_name TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE INDEX IF NOT EXISTS reaction_roles_message_idx ON reaction_roles (message_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS reaction_roles_unique ON reaction_roles (message_id, type, emoji_key)`,
  `CREATE TABLE IF NOT EXISTS role_select_panels (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    message_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    label TEXT NOT NULL,
    description TEXT,
    emoji TEXT,
    position INTEGER NOT NULL DEFAULT 0,
    placeholder TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE INDEX IF NOT EXISTS role_select_panels_message_idx ON role_select_panels (message_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS role_select_panels_unique ON role_select_panels (message_id, role_id)`,
  `CREATE TABLE IF NOT EXISTS autorole_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    role_ids TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS invite_stats (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    regular INTEGER NOT NULL DEFAULT 0,
    bonus INTEGER NOT NULL DEFAULT 0,
    leaves INTEGER NOT NULL DEFAULT 0,
    invited_by TEXT,
    invite_code TEXT,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS invite_stats_guild_user ON invite_stats (guild_id, user_id)`,
  `CREATE INDEX IF NOT EXISTS invite_stats_guild_idx ON invite_stats (guild_id)`,
  `CREATE TABLE IF NOT EXISTS member_counters (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    template TEXT NOT NULL,
    counter_type TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS member_counters_guild_channel ON member_counters (guild_id, channel_id)`,
  `CREATE INDEX IF NOT EXISTS member_counters_guild_idx ON member_counters (guild_id)`,
  `CREATE TABLE IF NOT EXISTS economy_guild_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    disabled INTEGER NOT NULL DEFAULT 0,
    daily_amount INTEGER NOT NULL DEFAULT 500,
    daily_cooldown_ms INTEGER NOT NULL DEFAULT 86400000,
    weekly_amount INTEGER NOT NULL DEFAULT 1000,
    weekly_cooldown_ms INTEGER NOT NULL DEFAULT 604800000,
    monthly_amount INTEGER NOT NULL DEFAULT 5000,
    monthly_cooldown_ms INTEGER NOT NULL DEFAULT 2592000000,
    work_cooldown_ms INTEGER NOT NULL DEFAULT 3600000,
    rob_cooldown_ms INTEGER NOT NULL DEFAULT 3000000,
    log_channel_id TEXT,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS economy_users (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    money INTEGER NOT NULL DEFAULT 0,
    bank INTEGER NOT NULL DEFAULT 0,
    last_daily TEXT,
    last_weekly TEXT,
    last_monthly TEXT,
    last_work TEXT,
    last_rob TEXT,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS economy_users_guild_user ON economy_users (guild_id, user_id)`,
  `CREATE INDEX IF NOT EXISTS economy_users_guild_idx ON economy_users (guild_id)`,
  `CREATE TABLE IF NOT EXISTS economy_shop_roles (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    price INTEGER NOT NULL,
    boost INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS economy_shop_roles_guild_role ON economy_shop_roles (guild_id, role_id)`,
  `CREATE INDEX IF NOT EXISTS economy_shop_roles_guild_idx ON economy_shop_roles (guild_id)`,
  `CREATE TABLE IF NOT EXISTS economy_owned_roles (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS economy_owned_roles_guild_user_role ON economy_owned_roles (guild_id, user_id, role_id)`,
  `CREATE INDEX IF NOT EXISTS economy_owned_roles_guild_user_idx ON economy_owned_roles (guild_id, user_id)`,
  `CREATE TABLE IF NOT EXISTS user_profiles (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    age INTEGER,
    description TEXT,
    gender TEXT,
    pronoun TEXT,
    birthday_day INTEGER,
    birthday_month INTEGER,
    birthday_year INTEGER,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS user_profiles_guild_user ON user_profiles (guild_id, user_id)`,
  `CREATE INDEX IF NOT EXISTS user_profiles_guild_idx ON user_profiles (guild_id)`,
  `CREATE TABLE IF NOT EXISTS rank_guild_settings (
    guild_id TEXT PRIMARY KEY NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    announce_enabled INTEGER NOT NULL DEFAULT 1,
    announce_channel_id TEXT,
    message TEXT,
    ignore_channels TEXT DEFAULT '[]',
    level_roles TEXT DEFAULT '{}',
    xp_cooldown_ms INTEGER NOT NULL DEFAULT 60000,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE TABLE IF NOT EXISTS rank_users (
    id TEXT PRIMARY KEY NOT NULL,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0,
    xp_total INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    last_xp_at TEXT,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS rank_users_guild_user ON rank_users (guild_id, user_id)`,
  `CREATE INDEX IF NOT EXISTS rank_users_guild_idx ON rank_users (guild_id)`,
];

const COLUMN_MIGRATIONS: ColumnMigration[] = [
  {
    table: 'music_settings',
    column: 'panel_mode',
    sql: `ALTER TABLE music_settings ADD COLUMN panel_mode TEXT NOT NULL DEFAULT 'standard'`,
  },
  {
    table: 'ticket_panel_items',
    column: 'custom_message',
    sql: `ALTER TABLE ticket_panel_items ADD COLUMN custom_message TEXT`,
  },
  {
    table: 'ticket_panel_items',
    column: 'image_url',
    sql: `ALTER TABLE ticket_panel_items ADD COLUMN image_url TEXT`,
  },
  {
    table: 'ticket_panels',
    column: 'ticket_category_id',
    sql: `ALTER TABLE ticket_panels ADD COLUMN ticket_category_id TEXT`,
  },
  {
    table: 'ticket_panels',
    column: 'transcript_channel_id',
    sql: `ALTER TABLE ticket_panels ADD COLUMN transcript_channel_id TEXT`,
  },
  {
    table: 'ticket_panels',
    column: 'log_channel_id',
    sql: `ALTER TABLE ticket_panels ADD COLUMN log_channel_id TEXT`,
  },
  {
    table: 'ticket_panels',
    column: 'support_role_ids',
    sql: `ALTER TABLE ticket_panels ADD COLUMN support_role_ids TEXT`,
  },
  {
    table: 'ticket_panels',
    column: 'system_message',
    sql: `ALTER TABLE ticket_panels ADD COLUMN system_message TEXT`,
  },
  {
    table: 'ticket_panels',
    column: 'panel_image_url',
    sql: `ALTER TABLE ticket_panels ADD COLUMN panel_image_url TEXT`,
  },
  {
    table: 'ticket_panels',
    column: 'name',
    sql: `ALTER TABLE ticket_panels ADD COLUMN name TEXT`,
  },
  {
    table: 'ticket_panels',
    column: 'open_mode',
    sql: `ALTER TABLE ticket_panels ADD COLUMN open_mode TEXT NOT NULL DEFAULT 'channel'`,
  },
  {
    table: 'music_settings',
    column: 'panel_message_ids',
    sql: `ALTER TABLE music_settings ADD COLUMN panel_message_ids TEXT`,
  },
  {
    table: 'social_notify_subscriptions',
    column: 'stream_settings',
    sql: `ALTER TABLE social_notify_subscriptions ADD COLUMN stream_settings TEXT`,
  },
  {
    table: 'social_notify_subscriptions',
    column: 'active_message_id',
    sql: `ALTER TABLE social_notify_subscriptions ADD COLUMN active_message_id TEXT`,
  },
  {
    table: 'social_notify_subscriptions',
    column: 'active_stream_id',
    sql: `ALTER TABLE social_notify_subscriptions ADD COLUMN active_stream_id TEXT`,
  },
  {
    table: 'social_notify_subscriptions',
    column: 'active_stream_started_at',
    sql: `ALTER TABLE social_notify_subscriptions ADD COLUMN active_stream_started_at TEXT`,
  },
  {
    table: 'social_notify_subscriptions',
    column: 'stream_snapshot',
    sql: `ALTER TABLE social_notify_subscriptions ADD COLUMN stream_snapshot TEXT`,
  },
  {
    table: 'social_notify_subscriptions',
    column: 'platform_id',
    sql: `ALTER TABLE social_notify_subscriptions ADD COLUMN platform_id TEXT`,
  },
  {
    table: 'social_notify_subscriptions',
    column: 'display_name',
    sql: `ALTER TABLE social_notify_subscriptions ADD COLUMN display_name TEXT`,
  },
  {
    table: 'social_notify_subscriptions',
    column: 'avatar_url',
    sql: `ALTER TABLE social_notify_subscriptions ADD COLUMN avatar_url TEXT`,
  },
  {
    table: 'bot_presence',
    column: 'status_messages',
    sql: `ALTER TABLE bot_presence ADD COLUMN status_messages TEXT`,
  },
  {
    table: 'bot_presence',
    column: 'status_rotate_enabled',
    sql: `ALTER TABLE bot_presence ADD COLUMN status_rotate_enabled INTEGER NOT NULL DEFAULT 1`,
  },
  {
    table: 'bot_presence',
    column: 'status_rotate_ms',
    sql: `ALTER TABLE bot_presence ADD COLUMN status_rotate_ms INTEGER NOT NULL DEFAULT 20000`,
  },
  {
    table: 'bot_presence',
    column: 'status_index',
    sql: `ALTER TABLE bot_presence ADD COLUMN status_index INTEGER NOT NULL DEFAULT 0`,
  },
  {
    table: 'bot_presence',
    column: 'activity_messages',
    sql: `ALTER TABLE bot_presence ADD COLUMN activity_messages TEXT`,
  },
  {
    table: 'bot_presence',
    column: 'activity_rotate_enabled',
    sql: `ALTER TABLE bot_presence ADD COLUMN activity_rotate_enabled INTEGER NOT NULL DEFAULT 1`,
  },
  {
    table: 'bot_presence',
    column: 'activity_rotate_ms',
    sql: `ALTER TABLE bot_presence ADD COLUMN activity_rotate_ms INTEGER NOT NULL DEFAULT 20000`,
  },
  {
    table: 'bot_presence',
    column: 'activity_index',
    sql: `ALTER TABLE bot_presence ADD COLUMN activity_index INTEGER NOT NULL DEFAULT 0`,
  },
  {
    table: 'bot_presence',
    column: 'presence_mode',
    sql: `ALTER TABLE bot_presence ADD COLUMN presence_mode TEXT NOT NULL DEFAULT 'custom'`,
  },
  {
    table: 'honeypot_settings',
    column: 'trigger_count',
    sql: `ALTER TABLE honeypot_settings ADD COLUMN trigger_count INTEGER NOT NULL DEFAULT 0`,
  },
];

function rowColumnName(row: Record<string, unknown>): string | null {
  const name = row.name ?? row.Name;
  return typeof name === 'string' ? name : null;
}

async function hasColumn(client: Client, table: string, column: string): Promise<boolean> {
  const result = await client.execute(`PRAGMA table_info(${table})`);
  return result.rows.some((row) => rowColumnName(row as Record<string, unknown>) === column);
}

export async function runPendingMigrations(client: Client): Promise<void> {
  for (const sqlStmt of TABLE_MIGRATIONS) {
    await client.execute(sqlStmt);
  }

  for (const migration of COLUMN_MIGRATIONS) {
    if (await hasColumn(client, migration.table, migration.column)) {
      continue;
    }

    await client.execute(migration.sql);
    logger.success(`[DB] Added ${migration.table}.${migration.column}`);
  }
}
