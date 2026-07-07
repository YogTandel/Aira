import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildNowPlayingPayload } from '@/commands/music/ui/buildNowPlayingUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { getWorkerForMember } from '@/music/fleet/assign';
import { buildFleetPlayReplyPayload } from '@/music/fleet/renderFleetCard';
import { renderNowPlayingCard } from '@/music/nowPlayingCard';
import { assertPlayer, assertVoice } from '@/music/utils';

export async function run(source: any) {
  const member = source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);

  if (isManagerBot() && isFleetMode()) {
    const voice = assertVoice(member);
    if (!voice.ok) return source.reply(voice.error);

    const slot = await getWorkerForMember(source.guild.id, voice.channel.id, source.client);
    if (!slot?.trackTitle) {
      return source.reply(buildSimpleReply(`${icons.cross} No track is currently playing.`, false));
    }

    const payload = await buildFleetPlayReplyPayload(
      source.client,
      source.guild.id,
      slot.workerId,
    );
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

  const musicard = await renderNowPlayingCard(player, player.current);

  return source.reply(buildNowPlayingPayload(musicard, player.paused));
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
