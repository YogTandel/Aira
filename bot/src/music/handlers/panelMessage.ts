import { buildMusicQueryFromMessage } from '@/music/resolve';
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
import { syncPanelPlaying, syncStandardPanelFromSlot } from '@/music/panel';
import { getPlayer } from '@/music/utils';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

const ERROR_TTL_MS = 6_000;
const SUCCESS_TTL_MS = 8_000;

async function sendTempNotice(channel: any, payload: any, ttlMs: number) {
  const msg = await channel
    .send({
      ...payload,
      allowedMentions: { parse: [] },
    })
    .catch(() => null);
  if (!msg) return;

  setTimeout(() => msg.delete().catch(() => null), ttlMs);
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
        await sendTempSuccess(message.channel, buildQueuedPlayReply(result, { fleetLabel: true }));
      } else {
        await sendTempSuccess(
          message.channel,
          `${icons.music} Assigned to **${label}** in **${channelName}**.`,
        );
      }
    } else if (hasMusicPanel(settings)) {
      // Standard setup: eagerly refresh panel (fleet workers won't fire manager trackStart).
      if (!result.workerId || result.workerId === '0') {
        const player = getPlayer(client, message.guild.id);
        if (player?.current) {
          void syncPanelPlaying(player, client, player.current).catch(() => null);
        }
      } else if (result.title) {
        void syncStandardPanelFromSlot(client, message.guild.id, {
          workerId: result.workerId,
          status: 'playing',
          trackTitle: result.title,
          trackAuthor: null,
          trackArtUrl: result.artworkUrl ?? null,
          positionMs: 0,
          durationMs: result.durationMs ?? 0,
          paused: false,
          loop: 'none',
          volume: 100,
        }).catch(() => null);
      }
    }

    return true;
  } catch (err) {
    logger.error('[Music] panel message error:', err);
    return false;
  }
}
