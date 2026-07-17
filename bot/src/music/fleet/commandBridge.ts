import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { getWorkerForMember } from '@/music/fleet/assign';
import { fleetControl, fleetDisconnect } from '@/music/fleet/router';
import { playerLabel } from '@/music/fleet/guildWorkers';
import { assertVoice } from '@/music/utils';
import type { WorkerId } from '@/music/fleet/types';

async function workerInMemberVoice(guildId: string, voiceChannelId: string, client?: any) {
  const slot = await getWorkerForMember(guildId, voiceChannelId, client);
  return slot?.workerId ?? null;
}

export async function tryFleetMusicAction(
  source: any,
  action: string,
  options?: { wait?: boolean; extra?: Record<string, unknown> },
): Promise<{ handled: true; reply: any } | { handled: false }> {
  if (!isManagerBot() || !isFleetMode()) return { handled: false };

  const member = source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const voice = assertVoice(member);
  if (!voice.ok) {
    return { handled: true, reply: source.reply(voice.error) };
  }

  const workerId = await workerInMemberVoice(source.guild.id, voice.channel.id, source.client);
  if (!workerId) {
    return {
      handled: true,
      reply: source.reply(
        buildSimpleReply(`${icons.cross} No player is active in your voice channel.`, true),
      ),
    };
  }

  if (action === 'leave') {
    await fleetDisconnect(source.guild.id, workerId, source.client);
    return {
      handled: true,
      reply: source.reply(
        buildSimpleReply(`${icons.music} ${playerLabel(workerId)} left **${voice.channel.name}**.`, false),
      ),
    };
  }

  const result = await fleetControl({
    guildId: source.guild.id,
    workerId,
    action,
    userId: source.user?.id ?? source.author?.id,
    extra: options?.extra,
    waitForReply: options?.wait ?? true,
    client: source.client,
  });

  const messages: Record<string, string> = {
    skip: `${icons.music} Skipped the current track.`,
    pause: `${icons.music} Paused.`,
    resume: `${icons.music} Resumed.`,
    clearqueue: `${icons.music} Queue cleared (now playing kept).`,
  };

  if (result && !result.ok) {
    return {
      handled: true,
      reply: source.reply(buildSimpleReply(result.error ?? `${icons.cross} Action failed.`, true)),
    };
  }

  if (action === 'queue' && result?.data) {
    return { handled: true, reply: source.reply(result.data as any) };
  }

  return {
    handled: true,
    reply: source.reply(
      buildSimpleReply(result?.message ?? messages[action] ?? `${icons.music} Done.`, false),
    ),
  };
}

export async function tryFleetPlayVoice(member: any, guild: any) {
  if (!isManagerBot() || !isFleetMode()) return null;

  const channel = member?.voice?.channel;
  if (!channel) {
    return { ok: false as const, reason: 'no_voice' as const };
  }

  const { assignWorker } = await import('@/music/fleet/assign');
  const assigned = await assignWorker(guild.id, channel.id, guild, guild?.client ?? member?.client);
  if (!assigned.ok) {
    return {
      ok: false as const,
      reason: assigned.reason === 'all_busy' ? ('all_busy' as const) : ('no_workers' as const),
    };
  }

  return { ok: true as const, channel, workerId: assigned.workerId as WorkerId };
}
