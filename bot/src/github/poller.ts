import type { Client } from 'discord.js';

import { githubNotifyConfig } from '@/github/config';
import {
  fetchGithubEvents,
  fetchRepoDetails,
  type GithubRepoDetails,
} from '@/github/api';
import {
  listEnabledGithubWatches,
  updateGithubWatchSeenIds,
  type GithubWatchRow,
} from '@/github/db';
import { normalizeGithubEvent } from '@/github/normalize';
import { buildGithubEventEmbed } from '@/github/embeds';
import { logger } from '@/utils/logger';

let pollerTimer: ReturnType<typeof setInterval> | null = null;
let polling = false;

const etags = new Map<string, string>();
const repoCache: Record<string, GithubRepoDetails> = {};

function watchKey(watch: GithubWatchRow) {
  return `${watch.kind}:${watch.target}`;
}

async function postEmbed(client: Client, channelId: string, embed: any) {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel || !('send' in channel) || typeof (channel as any).send !== 'function') {
    throw new Error(`channel ${channelId} missing or inaccessible`);
  }
  await (channel as any).send({ embeds: [embed] });
}

async function pollWatch(client: Client, watch: GithubWatchRow) {
  const key = watchKey(watch);
  const result = await fetchGithubEvents(watch.kind as any, watch.target, etags.get(key));

  if (result.status === 304 || result.status === 0) return;
  if (result.status !== 200) {
    logger.warn(
      `[GitHub] poll ${key} → HTTP ${result.status}` +
        (result.status === 401 || result.status === 403 || result.status === 404
          ? ' (check GITHUB_TOKEN can read this repo — private needs Contents+Metadata)'
          : ''),
    );
    return;
  }
  if (result.etag) etags.set(key, result.etag);

  const events = Array.isArray(result.data) ? result.data : [];
  const seen = new Set(watch.seenIds ?? []);
  const seeding = seen.size === 0;

  if (seeding) {
    logger.info(`[GitHub] seeding ${key} (${events.length} existing events, no spam)`);
  }

  const repoNames = new Set(
    events.map((e) => e.repo?.name).filter((n): n is string => Boolean(n)),
  );
  await Promise.all(
    [...repoNames]
      .filter((n) => !repoCache[n])
      .map(async (n) => {
        const details = await fetchRepoDetails(n);
        if (details) repoCache[n] = details;
      }),
  );

  let posted = 0;

  // API returns newest-first; reverse for chronological notify order.
  for (const apiEvent of [...events].reverse()) {
    if (!apiEvent.id) continue;
    if (seen.has(apiEvent.id)) continue;
    seen.add(apiEvent.id);

    if (seeding) continue;

    const normalized = normalizeGithubEvent(apiEvent, repoCache);
    if (!normalized) continue;

    if (watch.events?.length && !watch.events.includes(normalized.event)) continue;

    const embed = buildGithubEventEmbed(normalized.event, normalized.payload);
    if (!embed) {
      logger.debug(`[GitHub] skip ${key} ${normalized.event} (no embed)`);
      continue;
    }

    try {
      await postEmbed(client, watch.channelId, embed);
      posted += 1;
      logger.info(`[GitHub] posted ${normalized.event} for ${key} → #${watch.channelId}`);
    } catch (err) {
      logger.warn(
        `[GitHub] send failed ${watch.guildId}/${watch.channelId}: ${(err as Error).message}`,
      );
    }
  }

  if (!seeding && posted === 0 && events.length) {
    // Useful when debugging "webhook fired but bot silent"
    logger.debug(`[GitHub] ${key}: ${events.length} events fetched, 0 new to post`);
  }

  const bounded = [...seen];
  const trimmed = bounded.length > 500 ? bounded.slice(bounded.length - 300) : bounded;
  await updateGithubWatchSeenIds(watch.id, trimmed);
}

async function pollOnce(client: Client) {
  if (polling) return;
  polling = true;
  try {
    const watches = await listEnabledGithubWatches();
    for (const watch of watches) {
      try {
        await pollWatch(client, watch);
      } catch (err) {
        logger.error(`[GitHub] watch poll failed ${watch.kind}:${watch.target}`, err);
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  } catch (err) {
    logger.error('[GitHub] poll failed:', err);
  } finally {
    polling = false;
  }
}

export function startGithubNotifyPoller(client: Client) {
  if (!githubNotifyConfig.enabled) {
    logger.info('[GitHub] Notify poller disabled (GITHUB_NOTIFY_ENABLED=false)');
    return;
  }
  if (pollerTimer) return;

  logger.info(`[GitHub] Notify poller started (every ${githubNotifyConfig.pollMs}ms)`);
  void pollOnce(client);
  pollerTimer = setInterval(() => void pollOnce(client), githubNotifyConfig.pollMs);
}

export function stopGithubNotifyPoller() {
  if (pollerTimer) {
    clearInterval(pollerTimer);
    pollerTimer = null;
  }
}
