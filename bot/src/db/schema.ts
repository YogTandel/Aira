import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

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
