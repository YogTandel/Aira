import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { tryFleetMusicAction } from '@/music/fleet/commandBridge';
import { assertPlayer, assertSameVoice, assertVoice } from '@/music/utils';

export async function run(source: any) {
  const fleet = await tryFleetMusicAction(source, 'clearqueue');
  if (fleet.handled) return fleet.reply;

  const member = source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;

  const voice = assertVoice(member);
  if (!voice.ok) return source.reply(voice.error);

  const playerResult = assertPlayer(client, guildId);
  if (!playerResult.ok) return source.reply(playerResult.error);

  const same = assertSameVoice(member, playerResult.player);
  if (!same.ok) return source.reply(same.error);

  const player = playerResult.player;
  const count = player.queue?.length ?? 0;

  if (count === 0) {
    return source.reply(
      buildSimpleReply(`${icons.info} The queue is already empty.`, false),
    );
  }

  if (typeof player.queue?.clear === 'function') {
    player.queue.clear();
  }

  return source.reply(
    buildSimpleReply(
      `${icons.music} Cleared **${count}** track${count === 1 ? '' : 's'} from the queue.`,
      false,
    ),
  );
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
