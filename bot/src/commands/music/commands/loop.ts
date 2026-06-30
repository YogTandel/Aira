import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { assertPlayer, assertSameVoice, assertVoice } from '@/music/utils';

export async function run(source: any, mode: string) {
  const member = source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;

  const voice = assertVoice(member);
  if (!voice.ok) return source.reply(voice.error);

  const playerResult = assertPlayer(source.client, guildId);
  if (!playerResult.ok) return source.reply(playerResult.error);

  const same = assertSameVoice(member, playerResult.player);
  if (!same.ok) return source.reply(same.error);

  playerResult.player.setLoop(mode);

  return source.reply(
    buildSimpleReply(`${icons.music} Loop mode set to **${mode}**.`, false),
  );
}

export async function execute(interaction: any) {
  const mode = interaction.options.getString('mode', true);
  return run(interaction, mode);
}

export async function executePrefix(message: any, args: string[]) {
  const mode = (args[0] ?? 'none').toLowerCase();
  if (!['none', 'track', 'queue'].includes(mode)) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Loop modes: \`none\`, \`track\`, \`queue\`.`, false),
    );
  }
  return run(message, mode);
}
