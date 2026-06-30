import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildNowPlayingPayload } from '@/commands/music/ui/buildNowPlayingUI';
import { renderNowPlayingCard } from '@/music/nowPlayingCard';
import { assertPlayer } from '@/music/utils';

export async function run(source: any) {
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
