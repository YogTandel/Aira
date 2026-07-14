import { buildMusicQueryFromMessage } from '@/music/resolve';
import { getMusicSettings, isFleetMusicPanel, isMusicPanelChannel } from '@/music/db/musicDb';
import { playErrorText, playMusicFromMember } from '@/music/playMusic';
import { getWorkerForMember } from '@/music/fleet/assign';
import { renderUnifiedFleetPanel } from '@/music/fleet/masterPanel';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

const ERROR_TTL_MS = 6_000;
const SUCCESS_TTL_MS = 8_000;

async function sendTempNotice(channel: any, text: string, ttlMs: number) {
  const msg = await channel
    .send({
      ...buildSimpleReply(text),
      allowedMentions: { parse: [] },
    })
    .catch(() => null);
  if (!msg) return;

  setTimeout(() => msg.delete().catch(() => null), ttlMs);
}

async function sendTempError(channel: any, text: string) {
  await sendTempNotice(channel, text, ERROR_TTL_MS);
}

async function sendTempSuccess(channel: any, text: string) {
  await sendTempNotice(channel, text, SUCCESS_TTL_MS);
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
      return true;
    }

    if (isFleetMusicPanel(settings)) {
      if (result.workerId) {
        void renderUnifiedFleetPanel(client, message.guild.id, {
          refreshImage: true,
          forcePanelUpdate: true,
          imageWorkerIds: [result.workerId],
        }).catch(() => null);
      }
      const voiceId = message.member?.voice?.channelId;
      const slot = voiceId ? await getWorkerForMember(message.guild.id, voiceId, client) : null;
      const label =
        slot?.workerId === '0'
          ? 'Aira'
          : slot
            ? `Player ${slot.workerId}`
            : 'a player';
      const channelName = message.member?.voice?.channel?.name ?? 'your channel';

      if (result.queued) {
        const queuedText =
          result.type === 'playlist'
            ? `${icons.music} Added **${result.count}** track${result.count === 1 ? '' : 's'}${result.title ? ` from **${result.title}**` : ''} on ${label}.`
            : `${icons.music} Added **${result.title ?? 'track'}** to the queue on ${label}.`;
        await sendTempSuccess(message.channel, queuedText);
      } else {
        await sendTempSuccess(
          message.channel,
          `${icons.music} Assigned to **${label}** in **${channelName}**.`,
        );
      }
    }

    return true;
  } catch (err) {
    logger.error('[Music] panel message error:', err);
    return false;
  }
}
