import { logger } from '@/utils/logger';

/**
 * Soundy-style autoplay: search related tracks from last title/author and enqueue one.
 * Prefer this over Riffy's player.autoplay() which is less reliable with our rematch path.
 */
export async function runSoundyAutoplay(player: any, riffy: any): Promise<boolean> {
  if (!player?.isAutoplay) return false;
  if (!riffy?.resolve) {
    logger.warn(`[Music] autoplay: no riffy in ${player.guildId}`);
    return false;
  }

  const last =
    player.previous ??
    player._playingTrack ??
    player.current ??
    (Array.isArray(player._trackHistory) ? player._trackHistory[0] : null) ??
    (typeof player.queue?.previous?.at === 'function'
      ? player.queue.previous.at(0)
      : null);

  const title = String(last?.info?.title ?? '').trim();
  const author = String(last?.info?.author ?? '').trim();
  if (!title) {
    logger.warn(`[Music] autoplay: missing title in ${player.guildId}`);
    return false;
  }

  const query = author ? `${author} ${title}` : title;
  const requester = last?.info?.requester ?? last?.requester ?? { id: 'autoplay' };

  try {
    let resolved = await riffy.resolve({
      query,
      source: 'ytmsearch',
      requester,
    });

    if (!resolved?.tracks?.length) {
      resolved = await riffy.resolve({
        query,
        source: 'ytsearch',
        requester,
      });
    }

    if (!resolved?.tracks?.length) {
      resolved = await riffy.resolve({
        query,
        source: 'scsearch',
        requester,
      });
    }

    if (!resolved?.tracks?.length) {
      logger.warn(`[Music] autoplay: no results for "${query}"`);
      return false;
    }

    const lastId = last?.info?.identifier;
    const candidates = resolved.tracks.filter(
      (t: any) => t?.info?.identifier && t.info.identifier !== lastId,
    );
    const pool = candidates.length ? candidates : resolved.tracks;
    const selectedIndex = Math.min(Math.random() < 0.5 ? 1 : 3, pool.length - 1);
    const track = pool[selectedIndex] ?? pool[0];
    if (!track) return false;

    track.info.requester = requester;
    player.queue.add(track);

    if (!player.playing && !player.paused) {
      await player.play();
    }

    logger.info(
      `[Music] autoplay queued "${track.info?.title ?? 'Unknown'}" in ${player.guildId}`,
    );
    return true;
  } catch (err: any) {
    logger.warn(`[Music] autoplay failed in ${player.guildId}: ${err?.message ?? err}`);
    return false;
  }
}
