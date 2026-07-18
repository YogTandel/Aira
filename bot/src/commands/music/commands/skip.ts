import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { editNowPlayingState, resolveMusicardBuffer } from '@/music/nowPlayingCard';
import { tryFleetMusicAction } from '@/music/fleet/commandBridge';
import { assertPlayer, assertSameVoice, assertVoice } from '@/music/utils';

export async function run(source: any) {
  const fleet = await tryFleetMusicAction(source, 'skip');
  if (fleet.handled) return fleet.reply;

  const member =
    source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;

  const voice = assertVoice(member);
  if (!voice.ok) return source.reply(voice.error);

  const playerResult = assertPlayer(client, guildId);
  if (!playerResult.ok) return source.reply(playerResult.error);

  const same = assertSameVoice(member, playerResult.player);
  if (!same.ok) return source.reply(same.error);

  const player = playerResult.player;
  const isLastTrack = !player.queue?.length;
  const musicard = resolveMusicardBuffer(player);

  player.queueEndedByUser = 'skip';
  player.stop();

  if (isLastTrack && player.message) {
    await editNowPlayingState(player.message, musicard, {
      kind: 'disabled',
      label: 'Skipped',
    }).catch(() => null);
  }

  return source.reply(buildSimpleReply(`${icons.music} Skipped the current track.`, false));
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
