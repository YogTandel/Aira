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
