import { buildMusicQueryFromMessage, isSpotifyCollectionUrl } from '@/music/resolve';
import {
  getMusicSettings,
  hasMusicPanel,
  isFleetMusicPanel,
  isMusicPanelChannel,
} from '@/music/db/musicDb';
import { playErrorText, playMusicFromMember } from '@/music/playMusic';
import { buildQueuedPlayReply } from '@/music/buildQueuedPlayReply';
import { getWorkerForMember } from '@/music/fleet/assign';
import { renderUnifiedFleetPanel } from '@/music/fleet/masterPanel';
import { syncPanelPlaying } from '@/music/panel';
import { getPlayer } from '@/music/utils';
import { buildSpotifyLoadingReply } from '@/commands/spotify/ui';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

const ERROR_TTL_MS = 6_000;
const SUCCESS_TTL_MS = 8_000;
const LOADER_TTL_MS = 12_000;

async function sendTempNotice(channel: any, payload: any, ttlMs: number) {
  const msg = await channel
    .send({
      ...payload,
      allowedMentions: { parse: [] },
    })
    .catch(() => null);
  if (!msg) return null;

  setTimeout(() => msg.delete().catch(() => null), ttlMs);
  return msg;
}

async function sendTempError(channel: any, text: string) {
  await sendTempNotice(channel, buildSimpleReply(text), ERROR_TTL_MS);
}

async function sendTempSuccess(channel: any, payload: any) {
  await sendTempNotice(channel, payload, SUCCESS_TTL_MS);
}

export async function handleMusicPanelMessage(message: any, client: any) {
  try {
    if (!message.guild || message.author?.bot) return false;

    const settings = await getMusicSettings(message.guild.id);
    if (!isMusicPanelChannel(settings, message.channel.id)) return false;

    const query = buildMusicQueryFromMessage(message);
    if (!query) return false;

    await message.delete().catch(() => null);

    let loaderMsg: any = null;
    let lastLoaderEdit = 0;
    if (isSpotifyCollectionUrl(query)) {
      loaderMsg = await sendTempNotice(
        message.channel,
        buildSpotifyLoadingReply('Playlist', 'fetching'),
        LOADER_TTL_MS * 8,
      );
    }

    const result = await playMusicFromMember(
      client,
      message.member,
      message.channel.id,
      query,
      true,
      loaderMsg
        ? async (progress) => {
            const now = Date.now();
            if (now - lastLoaderEdit < 1500 && progress.current < progress.total) return;
            lastLoaderEdit = now;
            await loaderMsg
              .edit(buildSpotifyLoadingReply(progress.name || 'Playlist', progress.phase, progress))
              .catch(() => null);
          }
        : undefined,
    );

    if (loaderMsg) {
      await loaderMsg.delete().catch(() => null);
    }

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
        await sendTempSuccess(message.channel, buildQueuedPlayReply(result, { fleetLabel: true }));
      } else {
        await sendTempSuccess(
          message.channel,
          `${icons.music} Assigned to **${label}** in **${channelName}**.`,
        );
      }
    } else if (hasMusicPanel(settings)) {
      // Standard setup — wait briefly for trackStart, then force the now-playing card.
      const refreshStandardPanel = async () => {
        const player = getPlayer(client, message.guild.id);
        if (!player?.current) return false;
        return Boolean(await syncPanelPlaying(player, client, player.current).catch(() => false));
      };

      let synced = await refreshStandardPanel();
      for (const waitMs of [300, 800, 1_500, 3_000]) {
        if (synced) break;
        await new Promise((r) => setTimeout(r, waitMs));
        synced = await refreshStandardPanel();
      }
      if (!synced) {
        logger.warn(`[Music] panel card still idle after play in ${message.guild.id}`);
      }
    }

    return true;
  } catch (err) {
    logger.error('[Music] panel message error:', err);
    return false;
  }
}
