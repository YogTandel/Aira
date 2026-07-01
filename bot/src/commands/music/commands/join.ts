import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { waitForPlayerConnection } from '@/music/playerConnection';
import { waitForMusicBoot } from '@/music/recovery';
import {
  assertVoice,
  getBotVoiceChannel,
  getOrCreateMusicPlayer,
  getPlayer,
  isBotInVoiceChannel,
} from '@/music/utils';

export async function run(source: any) {
  const member = source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;
  const textChannelId = source.channel?.id;

  const voice = assertVoice(member);
  if (!voice.ok) return source.reply(voice.error);

  if (!(await waitForMusicBoot(client))) {
    return source.reply(
      buildSimpleReply(
        `${icons.cross} Music is still starting after a restart. Try again in a few seconds.`,
        false,
      ),
    );
  }

  if (isBotInVoiceChannel(source.guild, voice.channel.id)) {
    const existing = getPlayer(client, guildId);
    if (existing?.connected) {
      return source.reply(
        buildSimpleReply(`${icons.music} Already connected to **${voice.channel.name}**.`, true),
      );
    }
  }

  const botChannel = getBotVoiceChannel(source.guild);
  if (botChannel && botChannel.id !== voice.channel.id) {
    return source.reply(
      buildSimpleReply(
        `${icons.cross} I'm already in **${botChannel.name}**. Use \`/leave\` first.`,
        true,
      ),
    );
  }

  const player = getOrCreateMusicPlayer(client, guildId, voice.channel.id, textChannelId);
  if (!player) {
    return source.reply(buildSimpleReply(`${icons.cross} Could not join voice channel.`, true));
  }

  await waitForPlayerConnection(player, 6000);
  await setIdleVoiceStatus(client, player);

  return source.reply(
    buildSimpleReply(`${icons.music} Joined **${voice.channel.name}**.`, false),
  );
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
