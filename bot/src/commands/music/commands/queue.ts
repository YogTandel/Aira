import { buildQueueReply } from '@/music/queueDisplay';
import { assertPlayer, assertSameVoice, assertVoice } from '@/music/utils';

export async function run(source: any) {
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

  const payload = buildQueueReply(source.guild, player);
  if (!payload) return source.reply(playerResult.error);

  return source.reply(payload);
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
