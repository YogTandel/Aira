import type { SocialStreamSnapshot } from '@/db/schema';
import { socialNotifyConfig } from '@/social/embed/config';
import { fetchJson, fetchText } from '@/social/notify/fetchers/http';
import { resolveYoutubeChannelId } from '@/social/notify/youtube/resolveChannel';
import { isShortDuration, parseIso8601Duration } from '@/social/notify/youtube/duration';
import type { StreamStateResult } from '@/social/notify/stream/fetchStreamState';

export type YoutubeVideoItem = {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    channelId?: string;
    channelTitle?: string;
    publishedAt?: string;
    publishAt?: string;
    liveBroadcastContent?: 'none' | 'live' | 'upcoming';
    thumbnails?: { high?: { url?: string }; default?: { url?: string } };
  };
  contentDetails?: {
    duration?: string;
  };
  liveStreamingDetails?: {
    actualStartTime?: string;
    scheduledStartTime?: string;
    concurrentViewers?: string;
    activeLiveChatId?: string;
  };
  status?: {
    privacyStatus?: string;
    publishAt?: string;
  };
};

export type YoutubeVideoKind =
  | 'scheduled'
  | 'upcoming'
  | 'live'
  | 'premiere'
  | 'upload'
  | 'short'
  | 'skip';

export type YoutubeChannelInfo = {
  id: string;
  name: string;
  iconUrl?: string;
  customUrl?: string;
};

export type ClassifiedYoutubeVideo = {
  kind: YoutubeVideoKind;
  video: YoutubeVideoItem;
  contentId: string;
};

function apiKey(): string {
  const key = socialNotifyConfig.youtubeApiKey;
  if (!key) throw new Error('YOUTUBE_API_KEY is required for YouTube notifications');
  return key;
}

export async function fetchYoutubeChannelInfo(channelId: string): Promise<YoutubeChannelInfo> {
  const data = await fetchJson<{
    items?: {
      id: string;
      snippet?: {
        title?: string;
        customUrl?: string;
        thumbnails?: { default?: { url?: string } };
      };
    }[];
  }>(`https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${channelId}&key=${apiKey()}`);

  const item = data.items?.[0];
  if (!item?.id || !item.snippet?.title) {
    throw new Error('YouTube channel not found');
  }

  return {
    id: item.id,
    name: item.snippet.title,
    iconUrl: item.snippet.thumbnails?.default?.url,
    customUrl: item.snippet.customUrl?.replace(/^@/, ''),
  };
}

/** Verify a channel exists and return canonical channel ID (for subscribe). */
export async function verifyYoutubeChannel(target: string): Promise<string> {
  const channelId = await resolveYoutubeChannelId(target);
  if (!channelId) throw new Error('Could not resolve YouTube channel');
  const channel = await fetchYoutubeChannelInfo(channelId);
  return channel.id;
}

export async function fetchVideoDetails(videoIds: string[]): Promise<YoutubeVideoItem[]> {
  if (!videoIds.length) return [];
  const data = await fetchJson<{ items?: YoutubeVideoItem[] }>(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,liveStreamingDetails,status&id=${videoIds.join(',')}&key=${apiKey()}`,
  );
  return data.items ?? [];
}

async function fetchLatestVideoIdFromRss(channelId: string): Promise<string | null> {
  try {
    const xml = await fetchText(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
    );
    const id = xml.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
    return id ?? null;
  } catch {
    return null;
  }
}

async function fetchLatestVideoIdFromApi(channelId: string): Promise<string | null> {
  try {
    const data = await fetchJson<{
      items?: { id?: { videoId?: string } }[];
    }>(
      `https://www.googleapis.com/youtube/v3/search?part=id&channelId=${encodeURIComponent(channelId)}&order=date&type=video&maxResults=1&key=${apiKey()}`,
    );
    return data.items?.[0]?.id?.videoId ?? null;
  } catch {
    return null;
  }
}

async function fetchLatestVideoId(channelId: string): Promise<string | null> {
  return (
    (await fetchLatestVideoIdFromRss(channelId)) ?? (await fetchLatestVideoIdFromApi(channelId))
  );
}

async function fetchActiveLiveVideoId(channelId: string): Promise<string | null> {
  try {
    const data = await fetchJson<{
      items?: { id?: { videoId?: string } }[];
    }>(
      `https://www.googleapis.com/youtube/v3/search?part=id&channelId=${encodeURIComponent(channelId)}&eventType=live&type=video&maxResults=1&key=${apiKey()}`,
    );
    const fromSearch = data.items?.[0]?.id?.videoId;
    if (fromSearch) return fromSearch;
  } catch {
    // fall through to RSS check
  }

  try {
    const latestId = await fetchLatestVideoId(channelId);
    if (!latestId) return null;

    const [video] = await fetchVideoDetails([latestId]);
    if (video?.snippet?.liveBroadcastContent === 'live') return latestId;
  } catch {
    // no active live stream detected
  }

  return null;
}

function scheduledPublishAt(video: YoutubeVideoItem): Date | null {
  const raw = video.status?.publishAt ?? video.snippet?.publishAt;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isYoutubePremiere(video: YoutubeVideoItem): boolean {
  const scheduled = video.liveStreamingDetails?.scheduledStartTime;
  const duration = parseIso8601Duration(video.contentDetails?.duration);
  const lbc = video.snippet?.liveBroadcastContent;
  if (lbc === 'upcoming' && scheduled && duration > 0) return true;
  if (lbc === 'live' && scheduled && duration > 0 && duration <= 6 * 3_600) return true;
  return false;
}

export function classifyYoutubeVideo(video: YoutubeVideoItem): YoutubeVideoKind {
  const lbc = video.snippet?.liveBroadcastContent ?? 'none';
  const now = Date.now();
  const publishAt = scheduledPublishAt(video);

  if (lbc === 'upcoming') return 'upcoming';
  if (publishAt && publishAt.getTime() > now && lbc === 'none') return 'scheduled';

  if (lbc === 'live') {
    return isYoutubePremiere(video) ? 'premiere' : 'live';
  }

  if (lbc !== 'none') return 'skip';

  const publishedAt = video.snippet?.publishedAt;
  if (publishedAt && new Date(publishedAt).getTime() > now) return 'scheduled';

  if (isShortDuration(video.contentDetails?.duration)) return 'short';
  return 'upload';
}

function videoToSnapshot(
  video: YoutubeVideoItem,
  channel: YoutubeChannelInfo,
  kind: 'live' | 'premiere',
): SocialStreamSnapshot {
  const thumb =
    video.snippet?.thumbnails?.high?.url ??
    video.snippet?.thumbnails?.default?.url ??
    `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;

  return {
    title: video.snippet?.title ?? `${channel.name} is live`,
    thumbnailUrl: thumb,
    viewerCount: video.liveStreamingDetails?.concurrentViewers
      ? Number(video.liveStreamingDetails.concurrentViewers)
      : undefined,
    startedAt:
      video.liveStreamingDetails?.actualStartTime ?? video.liveStreamingDetails?.scheduledStartTime,
    broadcasterId: channel.id,
    displayName: channel.name,
    login: channel.customUrl ?? channel.id,
    profileImageUrl: channel.iconUrl,
    broadcastKind: kind,
    vodUrl: `https://www.youtube.com/watch?v=${video.id}`,
    vodThumbnailUrl: thumb,
  };
}

export async function fetchYoutubeStreamState(target: string): Promise<StreamStateResult> {
  const channelId = await resolveYoutubeChannelId(target);
  if (!channelId) throw new Error('Could not resolve YouTube channel');

  const [channel, liveVideoId] = await Promise.all([
    fetchYoutubeChannelInfo(channelId),
    fetchActiveLiveVideoId(channelId),
  ]);

  if (!liveVideoId) {
    return {
      live: false,
      snapshot: {
        title: `${channel.name} is offline`,
        displayName: channel.name,
        login: channel.id,
        profileImageUrl: channel.iconUrl,
      },
    };
  }

  const [video] = await fetchVideoDetails([liveVideoId]);
  if (!video) return { live: false };

  const kind = classifyYoutubeVideo(video);
  if (kind !== 'live' && kind !== 'premiere') {
    return { live: false };
  }

  return {
    live: true,
    streamId: video.id,
    startedAt: video.liveStreamingDetails?.actualStartTime ?? new Date().toISOString(),
    snapshot: videoToSnapshot(video, channel, kind),
  };
}

export async function fetchLatestPublishableVideo(
  channelId: string,
): Promise<ClassifiedYoutubeVideo | null> {
  const videoId = await fetchLatestVideoId(channelId);
  if (!videoId) return null;

  const [video] = await fetchVideoDetails([videoId]);
  if (!video) return null;

  const kind = classifyYoutubeVideo(video);
  if (kind === 'scheduled' || kind === 'upcoming' || kind === 'skip') return null;

  return { kind, video, contentId: video.id };
}

export function buildYoutubeContentFromVideo(
  video: YoutubeVideoItem,
  channel: YoutubeChannelInfo,
  kind: 'premiere' | 'upload' | 'short',
) {
  const url =
    kind === 'short'
      ? `https://youtu.be/${video.id}`
      : `https://www.youtube.com/watch?v=${video.id}`;
  const thumb =
    video.snippet?.thumbnails?.high?.url ??
    video.snippet?.thumbnails?.default?.url ??
    `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;

  const notifyKind = kind === 'short' ? 'short' : kind === 'premiere' ? 'premiere' : 'upload';
  const premiereDesc =
    kind === 'premiere' ? `🎬 **${channel.name}** premiere has started!` : undefined;
  const uploadDesc =
    kind === 'short'
      ? `📱 **${channel.name}** posted a new short`
      : `📺 **${channel.name}** uploaded a new video`;

  return {
    kind: notifyKind as 'premiere' | 'upload' | 'short',
    platform: 'youtube' as const,
    target: channel.id,
    contentId: video.id,
    title: video.snippet?.title ?? 'New video',
    description: kind === 'premiere' ? premiereDesc : uploadDesc,
    originalUrl: url,
    thumbnailUrl: thumb,
    authorName: channel.name,
    authorIconUrl: channel.iconUrl,
  };
}
