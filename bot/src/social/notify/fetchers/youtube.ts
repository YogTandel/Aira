import type { StreamStateResult } from '@/social/notify/stream/fetchStreamState';
import {
  buildYoutubeContentFromVideo,
  fetchLatestPublishableVideo,
  fetchYoutubeChannelInfo,
  fetchYoutubeStreamState,
} from '@/social/notify/youtube/fetchChannelState';
import {
  normalizeYoutubeTarget,
  resolveYoutubeChannelId,
  searchYoutubeChannels,
} from '@/social/notify/youtube/resolveChannel';
import type { FetchResult } from '@/social/notify/types';

export { normalizeYoutubeTarget, resolveYoutubeChannelId, searchYoutubeChannels };

export async function fetchYoutube(target: string): Promise<FetchResult> {
  const channelId = await resolveYoutubeChannelId(target);
  if (!channelId) throw new Error('Could not resolve YouTube channel');

  const channel = await fetchYoutubeChannelInfo(channelId);
  const streamState: StreamStateResult = await fetchYoutubeStreamState(target).catch(
    () => ({ live: false }),
  );

  if (streamState.live && streamState.snapshot && streamState.streamId) {
    const kind =
      streamState.snapshot.broadcastKind === 'premiere' ? 'premiere' : 'live';
    return {
      live: true,
      contents: [
        {
          kind,
          platform: 'youtube',
          target: channel.id,
          contentId: streamState.streamId,
          title: streamState.snapshot.title ?? `${channel.name} is live`,
          originalUrl:
            streamState.snapshot.vodUrl ??
            `https://www.youtube.com/watch?v=${streamState.streamId}`,
          thumbnailUrl: streamState.snapshot.thumbnailUrl,
          authorName: channel.name,
          authorIconUrl: channel.iconUrl,
          isLive: true,
        },
      ],
    };
  }

  const latest = await fetchLatestPublishableVideo(channel.id);
  if (!latest) return { contents: [], live: false };

  const content = buildYoutubeContentFromVideo(
    latest.video,
    channel,
    latest.kind as 'premiere' | 'upload' | 'short',
  );

  return { contents: [content], live: false };
}
