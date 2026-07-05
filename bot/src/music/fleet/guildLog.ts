import { AuditLogEvent } from 'discord.js';

import { getWorkerId, isWorkerBot } from '@/config/botRole';
import { logger } from '@/utils/logger';
import { publishFleetEvent } from '@/music/fleet/publish';
import { playerLabel } from '@/music/fleet/guildWorkers';

async function resolveBotInviter(guild: any, botUserId: string) {
  try {
    const logs = await guild.fetchAuditLogs({ limit: 5, type: AuditLogEvent.BotAdd });
    const entry = logs.entries.find((e: any) => e.target?.id === botUserId) ?? logs.entries.first();
    if (!entry?.executor) return null;
    return {
      id: entry.executor.id,
      tag: entry.executor.tag ?? entry.executor.username,
    };
  } catch {
    return null;
  }
}

async function publishFleetBotGuildEvent(
  client: any,
  guild: any,
  action: 'join' | 'leave',
) {
  const workerId = getWorkerId();
  if (!workerId || !client.user) return;

  const inviter = action === 'join' ? await resolveBotInviter(guild, client.user.id) : null;

  await publishFleetEvent('global', {
    type: 'FLEET_BOT_GUILD',
    action,
    workerId,
    botUserId: client.user.id,
    botTag: client.user.tag,
    guildId: guild.id,
    guildName: guild.name,
    memberCount: guild.memberCount ?? 0,
    inviterId: inviter?.id,
    inviterTag: inviter?.tag,
  });
}

export async function handleWorkerFleetGuildJoin(client: any, guild: any) {
  if (!isWorkerBot()) return;

  const workerId = getWorkerId();
  logger.info(`[Fleet] ${playerLabel(workerId!)} joined guild ${guild.name} (${guild.id})`);

  await publishFleetBotGuildEvent(client, guild, 'join').catch((err) => {
    logger.error('[Fleet] guild join log publish failed:', err);
  });
}

export async function handleWorkerFleetGuildLeave(client: any, guild: any) {
  if (!isWorkerBot()) return;

  const workerId = getWorkerId();
  logger.info(`[Fleet] ${playerLabel(workerId!)} left guild ${guild.name} (${guild.id})`);

  await publishFleetBotGuildEvent(client, guild, 'leave').catch((err) => {
    logger.error('[Fleet] guild leave log publish failed:', err);
  });
}
