import { boolean, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';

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
