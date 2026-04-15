import type { Client } from 'discord.js';

export interface ApplyGuildProfileOptions {
  client: Client;
  guildId: string;
  name?: string | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
}
