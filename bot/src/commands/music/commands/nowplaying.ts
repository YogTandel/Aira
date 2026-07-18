import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildNowPlayingCommandPayload } from '@/commands/music/ui/buildNowPlayingCommandUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { getWorkerForMember } from '@/music/fleet/assign';
import { buildFleetPlayReplyPayload } from '@/music/fleet/renderFleetCard';
import { assertPlayer, assertVoice } from '@/music/utils';

export async function run(source: any) {
  const member =
    source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);

  if (isManagerBot() && isFleetMode()) {
    const voice = assertVoice(member);
    if (!voice.ok) return source.reply(voice.error);

    const slot = await getWorkerForMember(source.guild.id, voice.channel.id, source.client);
    if (!slot?.trackTitle) {
      return source.reply(buildSimpleReply(`${icons.cross} No track is currently playing.`, false));
    }

    // Prefer local manager player UI when this VC is on Main Aira.
    if (slot.workerId === '0') {
      const playerResult = assertPlayer(source.client, source.guild.id);
      if (playerResult.ok && playerResult.player.current) {
        const payload = buildNowPlayingCommandPayload(playerResult.player);
        if (payload) return source.reply(payload);
      }
    }

    const payload = await buildFleetPlayReplyPayload(source.client, source.guild.id, slot.workerId);
    if (!payload) {
      return source.reply(buildSimpleReply(`${icons.cross} No track is currently playing.`, false));
    }

    return source.reply(payload);
  }

  const playerResult = assertPlayer(source.client, source.guild.id);
  if (!playerResult.ok) return source.reply(playerResult.error);

  const player = playerResult.player;
  if (!player.current) {
    return source.reply(buildSimpleReply(`${icons.cross} No track is currently playing.`, false));
  }

  const payload = buildNowPlayingCommandPayload(player);
  if (!payload) {
    return source.reply(buildSimpleReply(`${icons.cross} No track is currently playing.`, false));
  }

  return source.reply(payload);
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
