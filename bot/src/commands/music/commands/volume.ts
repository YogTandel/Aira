import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { assertPlayer, assertSameVoice, assertVoice } from '@/music/utils';
import { MAX_PLAYER_VOLUME, MIN_PLAYER_VOLUME, setPlayerVolume } from '@/music/volume';
import { refreshVolumeMusicards } from '@/music/refreshVolumeMusicards';

export async function run(source: any, amount: number) {
  const member =
    source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;

  const voice = assertVoice(member);
  if (!voice.ok) return source.reply(voice.error);

  const playerResult = assertPlayer(source.client, guildId);
  if (!playerResult.ok) return source.reply(playerResult.error);

  const same = assertSameVoice(member, playerResult.player);
  if (!same.ok) return source.reply(same.error);

  setPlayerVolume(playerResult.player, amount);

  void refreshVolumeMusicards({
    client: source.client,
    guildId,
    player: playerResult.player,
    message: playerResult.player.message,
  }).catch(() => null);

  return source.reply(buildSimpleReply(`${icons.music} Volume set to **${amount}%**.`, false));
}

export async function execute(interaction: any) {
  const amount = interaction.options.getInteger('amount', true);
  return run(interaction, amount);
}

export async function executePrefix(message: any, args: string[]) {
  const amount = parseInt(args[0] ?? '', 10);
  if (Number.isNaN(amount) || amount < MIN_PLAYER_VOLUME || amount > MAX_PLAYER_VOLUME) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Volume must be between ${MIN_PLAYER_VOLUME} and ${MAX_PLAYER_VOLUME}.`,
        false,
      ),
    );
  }
  return run(message, amount);
}
