import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { assertPlayer, assertSameVoice, assertVoice } from '@/music/utils';

export async function run(source: any) {
  const member =
    source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;

  const voice = assertVoice(member);
  if (!voice.ok) return source.reply(voice.error);

  const playerResult = assertPlayer(source.client, guildId);
  if (!playerResult.ok) return source.reply(playerResult.error);

  const same = assertSameVoice(member, playerResult.player);
  if (!same.ok) return source.reply(same.error);

  playerResult.player.isAutoplay = !playerResult.player.isAutoplay;

  return source.reply(
    buildSimpleReply(
      `${icons.music} Autoplay is now **${playerResult.player.isAutoplay ? 'enabled' : 'disabled'}**.`,
      false,
    ),
  );
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
