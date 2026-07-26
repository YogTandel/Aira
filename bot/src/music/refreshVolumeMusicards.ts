import { getMusicTheme } from '@/music/db/musicDb';
import { syncFleetPlayReplyCard } from '@/music/fleet/fleetPlayReply';
import { syncFleetPlayingUi } from '@/music/fleet/syncFleetPlayingUi';
import { clearFleetCardCache } from '@/music/fleet/fleetCardCache';
import type { WorkerId } from '@/music/fleet/types';
import { mirrorPlayingViews } from '@/music/panel';
import { syncNowPlayingMessage } from '@/music/nowPlayingCard';
import { themeShowsVolumeBar } from '@/music/themes';

/**
 * After a volume change, redraw musicards only for themes with a volume bar (melt/ease).
 * Other themes keep their static card image.
 */
export async function refreshVolumeMusicards(options: {
  client: any;
  guildId: string;
  player?: any;
  message?: any;
  workerId?: WorkerId;
  fleet?: boolean;
}) {
  const theme = await getMusicTheme(options.guildId);
  if (!themeShowsVolumeBar(theme)) return false;

  if (options.fleet) {
    const workerId = options.workerId ?? '0';
    clearFleetCardCache(options.guildId, workerId);
    await syncFleetPlayingUi(options.client, options.guildId, {
      workerId,
      player: options.player,
      forceImage: true,
    }).catch(() => null);
    await syncFleetPlayReplyCard(options.client, options.guildId, workerId, {
      player: options.player,
      forceImage: true,
    }).catch(() => null);
    return true;
  }

  if (options.message && options.player) {
    await syncNowPlayingMessage(options.message, options.player, { rerender: true }).catch(
      () => null,
    );
    await mirrorPlayingViews(options.client, options.player, options.message).catch(() => null);
    return true;
  }

  if (options.player?.message) {
    await syncNowPlayingMessage(options.player.message, options.player, {
      rerender: true,
    }).catch(() => null);
    return true;
  }

  return false;
}
