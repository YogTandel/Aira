import type { NotifyPlatform } from '@/social/notify/db';
import { fetchInstagram } from '@/social/notify/fetchers/instagram';
import { fetchKick } from '@/social/notify/fetchers/kick';
import { fetchTwitch } from '@/social/notify/fetchers/twitch';
import { fetchX } from '@/social/notify/fetchers/x';
import { fetchYoutube } from '@/social/notify/fetchers/youtube';
import type { FetchResult } from '@/social/notify/types';

export async function fetchPlatformContent(
  platform: NotifyPlatform,
  target: string,
): Promise<FetchResult> {
  switch (platform) {
    case 'youtube':
      return fetchYoutube(target);
    case 'twitch':
      return fetchTwitch(target);
    case 'kick':
      return fetchKick(target);
    case 'x':
      return fetchX(target);
    case 'instagram':
      return fetchInstagram(target);
    default:
      return { contents: [], live: false };
  }
}

export {
  normalizeInstagramTarget,
} from '@/social/notify/fetchers/instagram';
export { normalizeKickTarget } from '@/social/notify/fetchers/kick';
export { normalizeTwitchTarget } from '@/social/notify/fetchers/twitch';
export { normalizeXTarget } from '@/social/notify/fetchers/x';
export { normalizeYoutubeTarget } from '@/social/notify/fetchers/youtube';
