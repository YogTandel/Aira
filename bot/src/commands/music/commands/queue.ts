import { buildQueueReply } from '@/music/queueDisplay';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { tryFleetMusicAction } from '@/music/fleet/commandBridge';
import { assertPlayer, assertSameVoice, assertVoice } from '@/music/utils';

export async function run(source: any) {
  const member =
    source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;

  if (isManagerBot() && isFleetMode()) {
    const fleet = await tryFleetMusicAction(source, 'queue', { wait: true });
    if (fleet.handled) return fleet.reply;
    return;
  }

  const voice = assertVoice(member);
  if (!voice.ok) return source.reply(voice.error);

  const playerResult = assertPlayer(client, guildId);
  if (!playerResult.ok) return source.reply(playerResult.error);

  const same = assertSameVoice(member, playerResult.player);
  if (!same.ok) return source.reply(same.error);

  const player = playerResult.player;

  const payload = buildQueueReply(source.guild, player);
  if (!payload) return source.reply(playerResult.error);

  return source.reply(payload);
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
