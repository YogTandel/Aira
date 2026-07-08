import type { NotifyPlatform } from '@/social/notify/db';
import { suggestInstagramUsers } from '@/social/notify/fetchers/instagram';
import { searchKickChannels } from '@/social/notify/fetchers/kick';
import { searchTwitchChannels } from '@/social/notify/fetchers/twitch';
import { searchXUsers } from '@/social/notify/fetchers/x';
import { searchYoutubeChannels } from '@/social/notify/fetchers/youtube';
import type { CreatorSuggestion } from '@/social/notify/search/types';

export type { CreatorSuggestion } from '@/social/notify/search/types';

export async function searchCreators(
  platform: NotifyPlatform,
  query: string,
): Promise<CreatorSuggestion[]> {
  switch (platform) {
    case 'youtube':
      return searchYoutubeChannels(query);
    case 'twitch':
      return searchTwitchChannels(query);
    case 'kick':
      return searchKickChannels(query);
    case 'x':
      return searchXUsers(query);
    case 'instagram':
      return suggestInstagramUsers(query);
    default:
      return [];
  }
}
