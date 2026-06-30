import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';

export function formatTrackTime(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export function formatDurationLabel(ms: number) {
  if (!ms || ms <= 0) return 'Live';
  return formatTrackTime(ms);
}

export function getRiffy(client: any) {
  return client.riffy ?? null;
}

export function getPlayer(client: any, guildId: string) {
  return getRiffy(client)?.players?.get(guildId) ?? null;
}

export function getOrCreateMusicPlayer(
  client: any,
  guildId: string,
  voiceChannelId: string,
  textChannelId: string,
) {
  const riffy = getRiffy(client);
  if (!riffy) return null;

  const existing = riffy.players.get(guildId);
  if (existing) {
    if (existing.voiceChannel !== voiceChannelId) {
      existing.setVoiceChannel(voiceChannelId, { deaf: true, mute: false });
    }
    if (existing.textChannel !== textChannelId) {
      existing.setTextChannel(textChannelId);
    }
    return existing;
  }

  return riffy.createConnection({
    guildId,
    voiceChannel: voiceChannelId,
    textChannel: textChannelId,
    deaf: true,
  });
}

export function getVoiceChannel(member: any) {
  return member?.voice?.channel ?? null;
}

export function buildVoiceRequiredReply(ephemeral = false) {
  return buildSimpleReply(`${icons.cross} You must be in a voice channel.`, ephemeral);
}

export function buildPlayerRequiredReply(ephemeral = false) {
  return buildSimpleReply(`${icons.cross} Nothing is playing in this server.`, ephemeral);
}

export function buildSameVoiceRequiredReply(ephemeral = false) {
  return buildSimpleReply(
    `${icons.cross} You must be in the same voice channel as the bot.`,
    ephemeral,
  );
}

export function assertVoice(member: any) {
  const channel = getVoiceChannel(member);
  if (!channel) return { ok: false as const, error: buildVoiceRequiredReply() };
  return { ok: true as const, channel };
}

export function assertPlayer(client: any, guildId: string, ephemeral = false) {
  const player = getPlayer(client, guildId);
  if (!player) return { ok: false as const, error: buildPlayerRequiredReply(ephemeral) };
  return { ok: true as const, player };
}

export function assertSameVoice(member: any, player: any, ephemeral = false) {
  if (member.voice?.channelId !== player.voiceChannel) {
    return { ok: false as const, error: buildSameVoiceRequiredReply(ephemeral) };
  }
  return { ok: true as const };
}
