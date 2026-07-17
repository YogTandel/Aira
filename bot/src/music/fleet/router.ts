import { icons } from '@/utils/icons';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { assignWorker, assignErrorText } from '@/music/fleet/assign';
import {
  handleManagerFleetControl,
  disconnectManagerFleetPlayer,
} from '@/music/fleet/managerFleetControl';
import {
  createRequestId,
  publishFleetCommand,
  waitForFleetResult,
} from '@/music/fleet/publish';
import type { FleetPlayResult, WorkerId } from '@/music/fleet/types';
import { getWorkerForMember } from '@/music/fleet/assign';
import { clearWorkerBusy, getFleetState, getFleetSlot } from '@/music/fleet/state';

export async function fleetPlay(options: {
  guildId: string;
  voiceChannelId: string;
  textChannelId: string;
  query: string;
  requesterId: string;
  guild?: any;
  client?: any;
  /** When already chosen by tryFleetPlayVoice / assignWorker — skip a second claim. */
  workerId?: WorkerId;
}): Promise<FleetPlayResult> {
  if (!isFleetMode()) {
    return { ok: false, reason: 'no_workers' };
  }

  let workerId = options.workerId;
  if (!workerId) {
    const assigned = await assignWorker(
      options.guildId,
      options.voiceChannelId,
      options.guild,
      options.client,
    );
    if (!assigned.ok) {
      return {
        ok: false,
        reason: assigned.reason === 'all_busy' ? 'all_busy' : 'no_workers',
      };
    }
    workerId = assigned.workerId;
  }

  // Main Aira must play locally on the manager — never via Redis PLAY.
  if (workerId === '0') {
    return { ok: false, reason: 'error' };
  }

  const requestId = createRequestId();

  try {
    await publishFleetCommand(workerId, {
      type: 'PLAY',
      guildId: options.guildId,
      voiceChannelId: options.voiceChannelId,
      textChannelId: options.textChannelId,
      query: options.query,
      requesterId: options.requesterId,
      requestId,
    });

    const result = await waitForFleetResult(requestId, 25_000);

    if (result.type !== 'COMMAND_RESULT') {
      await clearWorkerBusy(workerId, options.guildId);
      return { ok: false, reason: 'timeout' };
    }

    if (!result.ok) {
      await clearWorkerBusy(workerId, options.guildId);
      const reason = (result.reason ?? result.error ?? 'error') as FleetPlayResult extends {
        ok: false;
      }
        ? FleetPlayResult['reason']
        : never;

      if (
        reason === 'empty' ||
        reason === 'spotify_api' ||
        reason === 'play_failed' ||
        reason === 'all_busy'
      ) {
        return { ok: false, reason };
      }
      return { ok: false, reason: 'error' };
    }

    if (result.resultType === 'playlist') {
      return {
        ok: true,
        type: 'playlist',
        count: result.count,
        title: result.title,
        workerId: result.workerId,
        queued: Boolean(result.queued),
        uri: result.uri,
        artworkUrl: result.artworkUrl,
        durationMs: result.durationMs,
        queuePosition: result.queuePosition,
      };
    }

    return {
      ok: true,
      type: 'track',
      title: result.title ?? 'Unknown',
      workerId: result.workerId,
      queued: Boolean(result.queued),
      uri: result.uri,
      artworkUrl: result.artworkUrl,
      durationMs: result.durationMs,
      queuePosition: result.queuePosition,
    };
  } catch {
    await clearWorkerBusy(workerId, options.guildId);
    return { ok: false, reason: 'timeout' };
  }
}

export async function fleetControl(options: {
  guildId: string;
  workerId: WorkerId;
  action: string;
  userId?: string;
  extra?: Record<string, unknown>;
  waitForReply?: boolean;
  client?: any;
}) {
  if (options.workerId === '0' && isManagerBot() && options.client) {
    return handleManagerFleetControl(options.client, options);
  }

  const requestId = createRequestId();

  await publishFleetCommand(options.workerId, {
    type: 'CONTROL',
    guildId: options.guildId,
    action: options.action,
    requestId,
    userId: options.userId,
    extra: options.extra,
  });

  if (!options.waitForReply) return null;

  try {
    const result = await waitForFleetResult(requestId, 15_000);
    return result.type === 'COMMAND_RESULT' ? result : null;
  } catch {
    return null;
  }
}

export async function fleetDisconnect(guildId: string, workerId: WorkerId, client?: any) {
  if (workerId === '0' && isManagerBot() && client) {
    await disconnectManagerFleetPlayer(client, guildId);
    return;
  }

  const requestId = createRequestId();
  await publishFleetCommand(workerId, { type: 'DISCONNECT', guildId, requestId });
  try {
    await waitForFleetResult(requestId, 10_000);
  } catch {
    // ignore
  }
}

export async function resolveWorkerForMember(guildId: string, voiceChannelId: string | null | undefined, client?: any) {
  if (!voiceChannelId) return null;
  const slot = await getWorkerForMember(guildId, voiceChannelId, client);
  return slot?.workerId ?? null;
}

export async function assertFleetPlayVoice(member: any, guild: any) {
  const channel = member?.voice?.channel;
  if (!channel) {
    return {
      ok: false as const,
      reason: 'no_voice' as const,
    };
  }

  if (!isManagerBot() || !isFleetMode()) {
    return { ok: true as const, channel };
  }

  const assigned = await assignWorker(guild.id, channel.id, guild, guild?.client);
  if (!assigned.ok) {
    return {
      ok: false as const,
      reason: assigned.reason === 'all_busy' ? ('all_busy' as const) : ('no_workers' as const),
    };
  }

  return { ok: true as const, channel, workerId: assigned.workerId };
}

export function fleetPlayErrorText(reason: string, presentCount = 0) {
  switch (reason) {
    case 'no_voice':
      return `${icons.cross} Join a voice channel first.`;
    case 'all_busy':
      if (presentCount <= 1) {
        return `${icons.cross} Main Aira is already playing in another voice channel.`;
      }
      return `${icons.cross} All ${presentCount} players in this server are busy. Try again when a slot is free.`;
    case 'no_workers':
      return `${icons.cross} No music player is available. Join a voice channel and try again.`;
    case 'spotify_api':
      return `${icons.cross} Could not load that track. Try a YouTube link or search by song name.`;
    case 'play_failed':
      return `${icons.cross} Failed to connect to voice. Try again.`;
    case 'timeout':
      return `${icons.cross} Player did not respond in time. Try again.`;
    case 'empty':
      return `${icons.cross} No results found.`;
    default:
      return `${icons.cross} Could not play that track.`;
  }
}

export async function getSlotForWorker(guildId: string, workerId: WorkerId) {
  const state = await getFleetState(guildId);
  return getFleetSlot(state, workerId);
}

export { assignErrorText };
