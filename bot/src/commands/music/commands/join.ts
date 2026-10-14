import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { waitForPlayerConnection } from '@/music/playerConnection';
import { isMusicSystemReady, waitForMusicBoot } from '@/music/recovery';
import { safeDeferReply } from '@/music/slashRespond';
import {
  assertVoice,
  getBotVoiceChannel,
  getOrCreateMusicPlayer,
  isBotInVoiceChannel,
} from '@/music/utils';

export async function run(source: any) {
  const member =
    source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;
  const textChannelId = source.channel?.id;
  const isSlash = Boolean(source?.deferReply);

  const voice = assertVoice(member);
  if (!voice.ok) {
    return isSlash && (source.deferred || source.replied)
      ? source.editReply(voice.error)
      : source.reply(voice.error);
  }

  // Defer before any potentially long wait — Discord times out slash commands after 3s.
  if (isSlash) await safeDeferReply(source);

  // Pure Discord voice-state checks need no audio node.
  if (isBotInVoiceChannel(source.guild, voice.channel.id)) {
    const payload = buildSimpleReply(
      `${icons.music} Already connected to **${voice.channel.name}**.`,
      true,
    );
    return isSlash && (source.deferred || source.replied)
      ? source.editReply(payload)
      : source.reply(payload);
  }

  const botChannel = getBotVoiceChannel(source.guild);
  if (botChannel && botChannel.id !== voice.channel.id) {
    const payload = buildSimpleReply(
      `${icons.cross} I'm already in **${botChannel.name}**. Use \`/leave\` first.`,
      true,
    );
    return isSlash && (source.deferred || source.replied)
      ? source.editReply(payload)
      : source.reply(payload);
  }

  // Only creating the player needs Lavalink.
  if (!isMusicSystemReady(client) && !(await waitForMusicBoot(client))) {
    const payload = buildSimpleReply(
      `${icons.cross} Audio node is not connected. Check \`/node\` status and \`src/config/nodes.ts\`, then try again.`,
      false,
    );
    return isSlash && (source.deferred || source.replied)
      ? source.editReply(payload)
      : source.reply(payload);
  }

  const player = getOrCreateMusicPlayer(client, guildId, voice.channel.id, textChannelId);
  if (!player) {
    const payload = buildSimpleReply(`${icons.cross} Could not join voice channel.`, true);
    return isSlash && (source.deferred || source.replied)
      ? source.editReply(payload)
      : source.reply(payload);
  }

  await waitForPlayerConnection(player, 3000);
  void setIdleVoiceStatus(client, player);

  const joined = buildSimpleReply(`${icons.music} Joined **${voice.channel.name}**.`, false);
  return isSlash && (source.deferred || source.replied)
    ? source.editReply(joined)
    : source.reply(joined);
}

export const execute = (interaction: any) => run(interaction);
export const executePrefix = (message: any) => run(message);
