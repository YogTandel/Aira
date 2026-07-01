import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildPlaySuccessPayload } from '@/music/ui/buildPlaylistUI';
import { isMusicUrl, searchMusicSuggestions } from '@/music/resolve';
import { playErrorText, playMusicFromQuery } from '@/music/playMusic';
import { assertPlayVoice } from '@/music/utils';
import { logger } from '@/utils/logger';

async function playQuery(source: any, query: string, requester: any) {
  const voice = assertPlayVoice(source.member, source.guild, source.client);
  if (!voice.ok) return source.reply(voice.error);

  if (!query.trim()) {
    return source.reply(buildSimpleReply(`${icons.cross} Provide a song name or URL.`, false));
  }

  const isSlash = Boolean(source.deferReply);
  if (isSlash) {
    await source.deferReply();
  }

  try {
    const result = await playMusicFromQuery({
      client: source.client,
      guildId: source.guild.id,
      voiceChannelId: voice.channel.id,
      textChannelId: source.channel.id,
      query,
      requester,
    });

    if (!result.ok) {
      const err = buildSimpleReply(playErrorText(result.reason), false);
      return isSlash ? source.editReply(err) : source.reply(err);
    }

    let message: string;
    let showPlaylistButton = false;

    if (result.type === 'playlist') {
      message = `${icons.music} Added **${result.count}** track${result.count === 1 ? '' : 's'}${result.title ? ` from **${result.title}**` : ''}.`;
    } else {
      message = `${icons.music} Added **${result.title}** to the queue.`;
      showPlaylistButton = true;
    }

    const payload = buildPlaySuccessPayload(message, showPlaylistButton);
    return isSlash ? source.editReply(payload) : source.reply(payload);
  } catch (err: any) {
    logger.error(`[Music] play command error: ${err?.message ?? err}`);
    const reply = buildSimpleReply(
      `${icons.cross} Failed to play. Check that at least one Lavalink node is online.`,
      false,
    );
    return isSlash ? source.editReply(reply) : source.reply(reply);
  }
}

export async function execute(interaction: any) {
  const query = interaction.options.getString('query', true);
  return playQuery(interaction, query, interaction.user);
}

export async function executePrefix(message: any, args: string[]) {
  return playQuery(message, args.join(' '), message.author);
}

export async function autocomplete(interaction: any) {
  const query = interaction.options.getFocused()?.trim() ?? '';

  if (!query) {
    return interaction.respond([]);
  }

  if (!isMusicUrl(query) && query.length < 2) {
    return interaction.respond([]);
  }

  try {
    const results = await searchMusicSuggestions(
      interaction.client.riffy,
      query,
      interaction.user,
    );
    return interaction.respond(results.slice(0, 25));
  } catch {
    return interaction.respond([]);
  }
}
