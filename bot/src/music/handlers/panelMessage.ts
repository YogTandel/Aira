import { buildMusicQueryFromMessage } from '@/music/resolve';
import { getMusicSettings, isMusicPanelChannel } from '@/music/db/musicDb';
import { playErrorText, playMusicFromMember } from '@/music/playMusic';
import { logger } from '@/utils/logger';

const ERROR_TTL_MS = 6_000;

async function sendTempError(channel: any, text: string) {
  const msg = await channel
    .send({ content: text, allowedMentions: { parse: [] } })
    .catch(() => null);
  if (!msg) return;

  setTimeout(() => msg.delete().catch(() => null), ERROR_TTL_MS);
}

export async function handleMusicPanelMessage(message: any, client: any) {
  try {
    if (!message.guild || message.author?.bot) return false;

    const settings = await getMusicSettings(message.guild.id);
    if (!isMusicPanelChannel(settings, message.channel.id)) return false;

    const query = buildMusicQueryFromMessage(message);
    if (!query) return false;

    await message.delete().catch(() => null);

    const result = await playMusicFromMember(
      client,
      message.member,
      message.channel.id,
      query,
      true,
    );

    if (!result.ok) {
      await sendTempError(message.channel, playErrorText(result.reason));
    }

    return true;
  } catch (err) {
    logger.error('[Music] panel message error:', err);
    return false;
  }
}
