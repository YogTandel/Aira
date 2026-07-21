import type { Client, Guild, VoiceChannel } from 'discord.js';
import { ChannelType } from 'discord.js';

import { applyTemplate } from '@/counter/placeholders';
import { getAllCounters } from '@/counter/db';
import { logger } from '@/utils/logger';

const REFRESH_MS = 5 * 60 * 1000;

let interval: ReturnType<typeof setInterval> | null = null;

async function refreshCounter(client: Client, guild: Guild, row: Awaited<ReturnType<typeof getAllCounters>>[number]) {
  const channel = await guild.channels.fetch(row.channelId).catch(() => null);
  if (!channel || channel.type !== ChannelType.GuildVoice) return;

  const name = await applyTemplate(guild, row.template, row.counterType);
  const voice = channel as VoiceChannel;
  if (voice.name === name) return;

  await voice.setName(name).catch(() => null);
}

async function refreshAll(client: Client) {
  let counters: Awaited<ReturnType<typeof getAllCounters>>;
  try {
    counters = await getAllCounters();
  } catch (err) {
    logger.error('[Counter] failed to query counters:', err);
    return;
  }
  if (!counters.length) return;

  for (const row of counters) {
    try {
      const guild = await client.guilds.fetch(row.guildId).catch(() => null);
      if (!guild) continue;
      await refreshCounter(client, guild, row);
    } catch (err) {
      logger.error('[Counter] refresh failed:', err);
    }
  }
}

export async function refreshGuildCounter(client: Client, guildId: string, channelId: string) {
  const counters = await getAllCounters();
  const row = counters.find((c) => c.guildId === guildId && c.channelId === channelId);
  if (!row) return;

  const guild = await client.guilds.fetch(guildId).catch(() => null);
  if (!guild) return;

  await refreshCounter(client, guild, row);
}

export function initCounterManager(client: Client) {
  void refreshAll(client);

  if (interval) clearInterval(interval);
  interval = setInterval(() => void refreshAll(client), REFRESH_MS);

  logger.info('✅ Member counter manager started');
}

export function stopCounterManager() {
  if (interval) {
    clearInterval(interval);
    interval = null;
  }
}
