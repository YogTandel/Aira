import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { antinuke, guildPrefixes } from '@/db/schema';
import { setAntinukeState } from '@/commands/security/antinuke/services/antinukeService';
import { setLoggerSettings } from '@/logger/db/loggerDb';
import type { LoggerChannelKey } from '@/logger/types';
import { saveGreetingDashboardSettings, type GreetingDashboardSaveBody } from '@/greeting/dashboardSave';
import { invalidateGuildPrefixCache } from '@/utils/getGuildPrefix';
import { setAutoroleIds } from '@/autorole/db';
import { setSuggestionChannel, setSuggestionEnabled } from '@/suggestions/db';
import { deleteCounterByChannel, upsertCounter } from '@/counter/db';
import type { MemberCounterType } from '@/db/schema';

type SaveBody = {
  prefix?: string;
  antinuke?: {
    enabled?: boolean;
    logChannelId?: string | null;
  };
  logger?: {
    enabled?: boolean;
    categoryId?: string | null;
    channels?: Partial<Record<LoggerChannelKey, string | null>>;
  };
  greeting?: GreetingDashboardSaveBody;
  autorole?: {
    roleIds?: string[];
  };
  suggestions?: {
    channelId?: string | null;
    enabled?: boolean;
  };
  counters?: {
    upsert?: Array<{ channelId: string; template: string; counterType: MemberCounterType }>;
    remove?: string[];
  };
};

export async function saveGuildDashboardSettings(guildId: string, body: SaveBody) {
  if (body.prefix !== undefined) {
    const prefix = String(body.prefix).trim().slice(0, 5);
    if (!prefix) throw new Error('Prefix cannot be empty');

    await db
      .insert(guildPrefixes)
      .values({
        guildId,
        prefix,
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: guildPrefixes.guildId,
        set: { prefix, updatedAt: new Date().toISOString() },
      });

    await invalidateGuildPrefixCache(guildId);
  }

  if (body.antinuke) {
    if (typeof body.antinuke.enabled === 'boolean') {
      await setAntinukeState(guildId, body.antinuke.enabled);
    }

    if (body.antinuke.logChannelId !== undefined) {
      await db
        .insert(antinuke)
        .values({
          guildId,
          enabled: false,
          logChannelId: body.antinuke.logChannelId,
        })
        .onConflictDoUpdate({
          target: antinuke.guildId,
          set: {
            logChannelId: body.antinuke.logChannelId,
            updatedAt: new Date().toISOString(),
          },
        });
    }
  }

  if (body.logger) {
    const updates: Record<string, unknown> = {};

    if (typeof body.logger.enabled === 'boolean') updates.enabled = body.logger.enabled;
    if (body.logger.categoryId !== undefined) updates.categoryId = body.logger.categoryId;

    if (body.logger.channels) {
      for (const [key, value] of Object.entries(body.logger.channels)) {
        updates[key] = value;
      }
    }

    if (Object.keys(updates).length) {
      await setLoggerSettings(guildId, updates as any);
    }
  }

  if (body.greeting) {
    await saveGreetingDashboardSettings(guildId, body.greeting);
  }

  if (body.autorole?.roleIds) {
    await setAutoroleIds(guildId, body.autorole.roleIds);
  }

  if (body.suggestions) {
    if (body.suggestions.channelId !== undefined && body.suggestions.channelId !== null) {
      await setSuggestionChannel(guildId, body.suggestions.channelId);
    }
    if (typeof body.suggestions.enabled === 'boolean') {
      await setSuggestionEnabled(guildId, body.suggestions.enabled);
    }
  }

  if (body.counters) {
    for (const entry of body.counters.upsert ?? []) {
      await upsertCounter(guildId, entry.channelId, entry.template, entry.counterType);
    }
    for (const channelId of body.counters.remove ?? []) {
      await deleteCounterByChannel(guildId, channelId);
    }
  }
}
