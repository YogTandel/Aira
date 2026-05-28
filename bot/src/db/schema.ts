import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Bot Profile (per server)
 */
export const botProfiles = pgTable('bot_profiles', {
  guildId: text('guild_id').primaryKey(),
  botName: text('bot_name'),
  avatarUrl: text('avatar_url'),
  bannerUrl: text('banner_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/**
 * Bot Presence (global)
 */
export const botPresence = pgTable('bot_presence', {
  id: text('id').primaryKey(),
  onlineStatus: text('online_status').default('online').notNull(),
  activityType: text('activity_type'),
  activityText: text('activity_text'),
  customStatus: text('custom_status'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/**
 *  No Prefix Users Table
 */
export const noPrefixUsers = pgTable('no_prefix_users', {
  id: varchar('id', { length: 255 }).primaryKey(),
  username: varchar('username', { length: 255 }).notNull(),
  enabled: boolean('enabled').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/**
 * Anti Nuke Table
 */
export const antinuke = pgTable('antinuke', {
  id: uuid('id').defaultRandom().primaryKey(),
  guildId: text('guild_id').notNull().unique(),
  enabled: boolean('enabled').default(false).notNull(),
  logChannelId: text('log_channel_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/**
 * ENUM
 */
export const punishmentEnum = pgEnum('antinuke_punishment', ['ban', 'kick', 'timeout']);

/**
 * Anti Nuke Protections
 */
export const antinukeProtections = pgTable(
  'antinuke_protections',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id')
      .notNull()
      .references(() => antinuke.guildId, {
        onDelete: 'cascade',
      }),
    key: text('key').notNull(),
    enabled: boolean('enabled').default(true).notNull(),
    limit: integer('limit').default(0).notNull(),
    punishment: punishmentEnum('punishment').default('ban').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    guildKeyUnique: unique().on(table.guildId, table.key),
    guildIndex: index('antinuke_protections_guild_idx').on(table.guildId),
  }),
);

/**
 * Whitelist Table
 */
export const whitelistTypeEnum = pgEnum('whitelist_type', ['user', 'role']);

export const whitelist = pgTable(
  'whitelist',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id')
      .notNull()
      .references(() => antinuke.guildId, {
        onDelete: 'cascade',
      }),
    targetId: text('target_id').notNull(),
    type: whitelistTypeEnum('type').notNull(),
    name: text('name'),
    all: boolean('all').default(false),
    ban: boolean('ban').default(false),
    unban: boolean('unban').default(false),
    kick: boolean('kick').default(false),
    prune: boolean('prune').default(false),
    botAdd: boolean('bot_add').default(false),
    channel: boolean('channel').default(false),
    role: boolean('role').default(false),
    roleMembers: boolean('role_members').default(false),
    mention: boolean('mention').default(false),
    webhook: boolean('webhook').default(false),
    emojiSticker: boolean('emoji_sticker').default(false),
    event: boolean('event').default(false),
    server: boolean('server').default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    uniqueTargetGuild: unique().on(table.guildId, table.targetId),
    guildIndex: index('whitelist_guild_idx').on(table.guildId),
    targetIndex: index('whitelist_target_idx').on(table.targetId),
  }),
);

/**
 * Extra Owners Table
 */
export const extraOwners = pgTable(
  'extra_owners',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id')
      .notNull()
      .references(() => antinuke.guildId, {
        onDelete: 'cascade',
      }),
    userId: text('user_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    uniqueOwner: unique().on(table.guildId, table.userId),
    guildIndex: index('extraowners_guild_idx').on(table.guildId),
  }),
);

/**
 * Jail Settings Table
 */
export const jailSettings = pgTable('jail_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: boolean('enabled').default(true).notNull(),
  jailRoleId: text('jail_role_id'),
  jailChannelId: text('jail_channel_id'),
  logChannelId: text('log_channel_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/**
 * Jailed Users Table
 */
export const jailedUsers = pgTable(
  'jailed_users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    jailedBy: text('jailed_by').notNull(),
    reason: text('reason').default('No reason'),
    previousRoles: text('previous_roles').array().notNull(),
    jailedAt: timestamp('jailed_at').defaultNow().notNull(),
    releaseAt: timestamp('release_at'),
    releasedAt: timestamp('released_at'),
    active: boolean('active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    uniqueJail: unique().on(table.guildId, table.userId),
    guildIndex: index('jailed_users_guild_idx').on(table.guildId),
    userIndex: index('jailed_users_user_idx').on(table.userId),
    activeIndex: index('jailed_users_active_idx').on(table.guildId, table.active),
  }),
);

/**
 * Jail Logs Table
 */
export const jailActionEnum = pgEnum('jail_action', ['jail', 'unjail']);

export const jailLogs = pgTable(
  'jail_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    action: jailActionEnum('action').notNull(),
    moderatorId: text('moderator_id').notNull(),
    reason: text('reason'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    guildIndex: index('jail_logs_guild_idx').on(table.guildId),
  }),
);

/**
 * Automod Settings Table
 */
export const automodPunishmentEnum = pgEnum('automod_punishment', ['warn', 'timeout']);

export const automodTriggerEnum = pgEnum('automod_trigger_type', [
  'keyword',
  'spam',
  'keyword_preset',
  'mention_spam',
]);

export const automodEventEnum = pgEnum('automod_event_type', ['message_send', 'member_update']);

export const automodSettingsActionEnum = pgEnum('automod_action_type', [
  'block_message',
  'send_alert',
  'timeout',
]);

export const automodWhitelistTypeEnum = pgEnum('automod_whitelist_type', ['user', 'role']);

export const automodActionEnum = pgEnum('automod_action', ['warn', 'timeout']);

export const automodSettings = pgTable(
  'automod_settings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id').notNull(),
    discordRuleId: text('discord_rule_id'),
    name: text('name').notNull(),
    eventType: automodEventEnum('event_type').default('message_send'),
    triggerType: automodTriggerEnum('trigger_type').notNull(),
    triggerMetadata: jsonb('trigger_metadata').$type<{
      keyword_filter?: string[];
      regex_patterns?: string[];
      presets?: number[];
      mention_total_limit?: number;
    }>(),
    actions: jsonb('actions').$type<
      {
        type: 'block_message' | 'send_alert' | 'timeout';
        metadata?: {
          channel_id?: string;
          duration_seconds?: number;
        };
      }[]
    >(),
    exemptRoles: text('exempt_roles').array().default([]),
    exemptChannels: text('exempt_channels').array().default([]),
    enabled: boolean('enabled').default(true),
    punishment: automodPunishmentEnum('punishment').default('warn'),
    timeoutDuration: text('timeout_duration'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => ({
    guildIndex: index('automod_settings_guild_idx').on(table.guildId),
    discordRuleUnique: unique().on(table.guildId, table.discordRuleId),
    enabledIndex: index('automod_settings_enabled_idx').on(table.guildId, table.enabled),
  }),
);

/**
 * Automod Whitelist Table
 */
export const automodWhitelist = pgTable(
  'automod_whitelist',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id').notNull(),
    type: automodWhitelistTypeEnum('type').notNull(),
    targetId: text('target_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    uniqueTarget: unique().on(table.guildId, table.type, table.targetId),
    guildIndex: index('automod_wl_guild_idx').on(table.guildId),
    targetIndex: index('automod_wl_target_idx').on(table.targetId),
  }),
);

/**
 * Automod Logs Table
 */
export const automodLogs = pgTable(
  'automod_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    ruleId: uuid('rule_id').references(() => automodSettings.id),
    rule: text('rule'),
    action: automodActionEnum('action').notNull(),
    triggerType: automodTriggerEnum('trigger_type'),
    content: text('content'),
    moderatorId: text('moderator_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    guildIndex: index('automod_logs_guild_idx').on(table.guildId),
    userIndex: index('automod_logs_user_idx').on(table.userId),
    actionIndex: index('automod_logs_action_idx').on(table.action),
    ruleIndex: index('automod_logs_rule_idx').on(table.ruleId),
  }),
);
