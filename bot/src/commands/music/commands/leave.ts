import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { stopPlaybackClearQueue } from '@/music/voiceMonitor';
import { isStay247Enabled } from '@/music/db/musicDb';
import { tryFleetMusicAction } from '@/music/fleet/commandBridge';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import {
  assertPlayer,
  assertSameVoice,
  getBotVoiceChannel,
} from '@/music/utils';

export async function run(source: any) {
  const fleet = await tryFleetMusicAction(source, 'leave');
  if (fleet.handled) return fleet.reply;

  const member = source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;

  const botChannel = getBotVoiceChannel(source.guild);
  if (!botChannel) {
    return source.reply(buildSimpleReply(`${icons.cross} I'm not in a voice channel.`, true));
  }

  const playerResult = assertPlayer(client, guildId, true);
  if (!playerResult.ok) {
    return source.reply(buildSimpleReply(`${icons.cross} I'm not in a voice channel.`, true));
  }

  const same = assertSameVoice(member, playerResult.player, true);
  if (!same.ok) return source.reply(same.error);

  const player = playerResult.player;
  const stay247 = await isStay247Enabled(guildId);

  if (stay247) {
    await stopPlaybackClearQueue(client, player, true);
  } else {
    await setIdleVoiceStatus(client, player).catch(() => null);
    player.destroy();
  }

  return source.reply(buildSimpleReply(`${icons.music} Left **${botChannel.name}**.`, false));
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
