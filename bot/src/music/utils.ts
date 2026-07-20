import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { DEFAULT_PLAYER_VOLUME } from '@/music/volume';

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
    const sameChannel = existing.voiceChannel === voiceChannelId;

    // Same VC — reuse even while still connecting (destroying races play()).
    if (sameChannel) {
      if (existing.textChannel !== textChannelId) {
        try {
          existing.setTextChannel(textChannelId);
        } catch {
          // ignore
        }
      }
      return existing;
    }

    // Different VC — tear down and rejoin.
    try {
      existing.destroy();
    } catch {
      // ignore
    }
  }

  const player = riffy.createConnection({
    guildId,
    voiceChannel: voiceChannelId,
    textChannel: textChannelId,
    deaf: true,
    defaultVolume: DEFAULT_PLAYER_VOLUME,
  });

  if (player) {
    try {
      player.setLoop('none');
    } catch {
      // ignore
    }
    player.isAutoplay = false;
  }

  return player;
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

export function buildBotBusyVoiceReply(channelName: string, ephemeral = false) {
  return buildSimpleReply(
    `${icons.cross} I'm already playing in **${channelName}**. Join that channel to add songs.`,
    ephemeral,
  );
}

export function assertVoice(member: any) {
  const channel = getVoiceChannel(member);
  if (!channel) return { ok: false as const, error: buildVoiceRequiredReply() };
  return { ok: true as const, channel };
}

/** Reject play when the bot is already connected in another voice channel. */
export function assertPlayVoice(member: any, guild: any, client: any, ephemeral = false) {
  const channel = getVoiceChannel(member);
  if (!channel) {
    return {
      ok: false as const,
      reason: 'no_voice' as const,
      error: buildVoiceRequiredReply(ephemeral),
    };
  }

  const player = getPlayer(client, guild.id);
  const botChannel = getBotVoiceChannel(guild);
  const activeChannelId = player?.voiceChannel ?? botChannel?.id;

  if (activeChannelId && activeChannelId !== channel.id) {
    const name =
      botChannel?.name ??
      guild.channels.cache.get(activeChannelId)?.name ??
      'another channel';

    return {
      ok: false as const,
      reason: 'wrong_voice' as const,
      error: buildBotBusyVoiceReply(name, ephemeral),
    };
  }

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

export function getBotVoiceChannel(guild: any) {
  return guild?.members?.me?.voice?.channel ?? null;
}

export function isBotInVoiceChannel(guild: any, channelId?: string) {
  const channel = getBotVoiceChannel(guild);
  if (!channel) return false;
  if (!channelId) return true;
  return channel.id === channelId;
}
