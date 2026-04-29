import {
  boolean,
  index,
  integer,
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
export const automodPunishmentEnum = pgEnum('automod_punishment', [
  'warn',
  'timeout',
  'kick',
  'ban',
]);

export const automodSettings = pgTable('automod_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: boolean('enabled').default(false),
  punishment: automodPunishmentEnum('punishment').default('warn'),
  timeoutDuration: text('timeout_duration'),
  antiSpam: boolean('anti_spam').default(false),
  antiLinks: boolean('anti_links').default(false),
  antiCaps: boolean('anti_caps').default(false),
  antiInvite: boolean('anti_invite').default(false),
  antiMentionSpam: boolean('anti_mention_spam').default(false),
  maxMentions: text('max_mentions'),
  capsPercentage: text('caps_percentage'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

/**
 * Automod Whitelist Table
 */
export const automodWhitelistTypeEnum = pgEnum('automod_whitelist_type', ['user', 'role']);

export const automodWhitelist = pgTable(
  'automod_whitelist',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id').notNull(),
    type: automodWhitelistTypeEnum('type').notNull(),
    targetId: text('target_id').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    uniqueTarget: unique().on(table.guildId, table.targetId),
    guildIndex: index('automod_wl_guild_idx').on(table.guildId),
    targetIndex: index('automod_wl_target_idx').on(table.targetId),
  }),
);

/**
 * Automod Logs Table
 */
export const automodActionEnum = pgEnum('automod_action', [
  'warn',
  'timeout',
  'kick',
  'ban',
  'delete',
]);

export const automodLogs = pgTable(
  'automod_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    action: automodActionEnum('action').notNull(),
    rule: text('rule'),
    content: text('content'),
    moderatorId: text('moderator_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    guildIndex: index('automod_logs_guild_idx').on(table.guildId),
    userIndex: index('automod_logs_user_idx').on(table.userId),
    actionIndex: index('automod_logs_action_idx').on(table.action),
  }),
);
