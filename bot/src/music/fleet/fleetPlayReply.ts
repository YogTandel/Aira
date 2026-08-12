import { buildFleetPlayReplyPayload, buildFleetVcCardPayload } from '@/music/fleet/renderFleetCard';
import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { buildFleetSlotFromPlayer } from '@/music/fleet/workerState';
import { cacheMusicard } from '@/music/nowPlayingCard';
import { isManagerBot } from '@/config/botRole';
import { getPlayer } from '@/music/utils';
import {
  buildMusicardV2ControlsOnly,
  buildMusicardV2StripControls,
  musicardFileNamesFromMessage,
  MUSICARD_FILENAME,
  type MusicardActionRows,
} from '@/music/ui/buildMusicardV2';
import { logger } from '@/utils/logger';

type FleetPlayReplyRef = {
  message: any;
  workerId: WorkerId;
  guildId: string;
  finalized: boolean;
  trackKey: string;
  lastImageAt: number;
  paused: boolean;
};

const playReplyByKey = new Map<string, FleetPlayReplyRef>();

function refKey(guildId: string, workerId: WorkerId) {
  return `${guildId}:${workerId}`;
}

function buildTrackKey(slot: FleetSlot | undefined) {
  if (!slot?.trackTitle || (slot.status !== 'playing' && slot.status !== 'paused')) {
    return `idle:${slot?.workerId ?? '?'}`;
  }
  return `${slot.workerId}|${slot.trackTitle}|${slot.trackAuthor ?? ''}|${slot.status}`;
}

function isActiveSlot(slot: FleetSlot | undefined) {
  return Boolean(slot?.trackTitle && (slot.status === 'playing' || slot.status === 'paused'));
}

export function registerFleetPlayReply(guildId: string, workerId: WorkerId, message: any) {
  if (!message?.id) return;
  playReplyByKey.set(refKey(guildId, workerId), {
    message,
    workerId,
    guildId,
    finalized: false,
    trackKey: '',
    lastImageAt: 0,
    paused: false,
  });
}

export function markFleetPlayReplyActive(guildId: string, workerId: WorkerId) {
  const ref = playReplyByKey.get(refKey(guildId, workerId));
  if (ref) ref.finalized = false;
}

export function clearFleetPlayReply(guildId: string, workerId?: WorkerId) {
  if (workerId !== undefined) {
    playReplyByKey.delete(refKey(guildId, workerId));
    return;
  }

  for (const key of playReplyByKey.keys()) {
    if (key.startsWith(`${guildId}:`)) {
      playReplyByKey.delete(key);
    }
  }
}

async function resolveSlot(
  client: any,
  guildId: string,
  workerId: WorkerId,
  player?: any,
  slotOverride?: FleetSlot,
) {
  if (slotOverride) return slotOverride;
  if (player && (player.playing || player.paused)) {
    return buildFleetSlotFromPlayer(workerId, guildId, client, player);
  }
  if (workerId === '0' && isManagerBot()) {
    const local = getPlayer(client, guildId);
    if (local && (local.playing || local.paused)) {
      return buildFleetSlotFromPlayer('0', guildId, client, local);
    }
  }
  return null;
}

function shouldRefreshImage(ref: FleetPlayReplyRef, slot: FleetSlot, force = false) {
  if (force) return true;
  return ref.trackKey !== buildTrackKey(slot);
}

function shouldRefreshControls(ref: FleetPlayReplyRef, slot: FleetSlot) {
  return ref.paused !== Boolean(slot.paused);
}

/** Strip buttons from a /play reply — keep music card image only. */
export async function endFleetPlayReplyCard(guildId: string, workerId: WorkerId, _player?: any) {
  const ref = playReplyByKey.get(refKey(guildId, workerId));
  if (!ref || ref.finalized) return false;

  ref.finalized = true;

  await ref.message
    .edit(
      buildMusicardV2StripControls(musicardFileNamesFromMessage(ref.message)),
    )
    .catch(() => null);

  return true;
}

/** Keep /play slash reply image + controls in sync on track/control events. */
export async function syncFleetPlayReplyCard(
  client: any,
  guildId: string,
  workerId: WorkerId,
  options?: {
    player?: any;
    slot?: FleetSlot;
    forceImage?: boolean;
  },
) {
  if (!isManagerBot()) return false;

  const ref = playReplyByKey.get(refKey(guildId, workerId));
  if (!ref || ref.finalized) return false;

  const slot = await resolveSlot(client, guildId, workerId, options?.player, options?.slot);
  if (!isActiveSlot(slot ?? undefined)) {
    await endFleetPlayReplyCard(guildId, workerId, options?.player);
    return false;
  }

  const activeSlot = slot!;
  const refreshImage = shouldRefreshImage(ref, activeSlot, Boolean(options?.forceImage));
  const refreshControls = shouldRefreshControls(ref, activeSlot);

  if (!refreshImage && !refreshControls) return false;

  const player = options?.player ?? (workerId === '0' ? getPlayer(client, guildId) : undefined);

  const payload = player
    ? await buildFleetVcCardPayload(client, guildId, workerId, player)
    : await buildFleetPlayReplyPayload(client, guildId, workerId);

  if (!payload) {
    await endFleetPlayReplyCard(guildId, workerId, player);
    return false;
  }

  try {
    if (refreshImage) {
      await ref.message.edit(payload);
      if (payload.files?.[0]?.attachment) {
        cacheMusicard(ref.message.id, payload.files[0].attachment as Buffer);
      }
      ref.lastImageAt = Date.now();
      ref.trackKey = buildTrackKey(activeSlot);
    } else {
      const fileNames = musicardFileNamesFromMessage(ref.message);
      if (fileNames.length === 0) {
        // No attachment on the message — do a full edit to re-upload the image.
        await ref.message.edit(payload);
        if (payload.files?.[0]?.attachment) {
          cacheMusicard(ref.message.id, payload.files[0].attachment as Buffer);
        }
        ref.lastImageAt = Date.now();
        ref.trackKey = buildTrackKey(activeSlot);
      } else {
        await ref.message.edit(
          buildMusicardV2ControlsOnly({
            fileNames,
            components: (payload.components ?? []).slice(1) as MusicardActionRows,
          }),
        );
      }
    }

    ref.paused = Boolean(activeSlot.paused);
    return true;
  } catch (err) {
    logger.error('[Fleet] play reply sync error:', err);
    return false;
  }
}
