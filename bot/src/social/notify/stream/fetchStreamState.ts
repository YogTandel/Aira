import type { SocialStreamSnapshot } from '@/db/schema';
import { socialNotifyConfig } from '@/social/embed/config';
import { fetchJson, normalizeTarget } from '@/social/notify/fetchers/http';
import { getTwitchToken } from '@/social/notify/fetchers/twitchAuth';
import {
  formatStreamDuration,
  parseTwitchVodDuration,
} from '@/social/notify/stream/messageTemplate';

export type StreamStateResult = {
  live: boolean;
  streamId?: string;
  startedAt?: string;
  snapshot?: SocialStreamSnapshot;
};

type TwitchStream = {
  id: string;
  user_id: string;
  user_name: string;
  user_login: string;
  title: string;
  game_name?: string;
  viewer_count?: number;
  started_at?: string;
  thumbnail_url: string;
};

type TwitchUser = {
  id: string;
  login: string;
  display_name: string;
  profile_image_url?: string;
  offline_image_url?: string;
};

type TwitchVideo = {
  id: string;
  stream_id: string;
  url: string;
  thumbnail_url: string;
  duration: string;
};

export async function fetchTwitchStreamState(login: string): Promise<StreamStateResult> {
  const userLogin = normalizeTarget(login);
  const token = await getTwitchToken();
  const headers = {
    'Client-Id': socialNotifyConfig.twitchClientId,
    Authorization: `Bearer ${token}`,
  };

  const [streamRes, userRes] = await Promise.all([
    fetchJson<{ data: TwitchStream[] }>(
      `https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(userLogin)}`,
      { headers },
    ),
    fetchJson<{ data: TwitchUser[] }>(
      `https://api.twitch.tv/helix/users?login=${encodeURIComponent(userLogin)}`,
      { headers },
    ),
  ]);

  const stream = streamRes.data?.[0];
  const user = userRes.data?.[0];

  if (!stream) {
    return { live: false, snapshot: user ? offlineTwitchSnapshot(user) : undefined };
  }

  const thumb = stream.thumbnail_url
    .replace('{width}', '1280')
    .replace('{height}', '720');

  return {
    live: true,
    streamId: stream.id,
    startedAt: stream.started_at,
    snapshot: {
      title: stream.title,
      game: stream.game_name,
      thumbnailUrl: thumb,
      viewerCount: stream.viewer_count,
      startedAt: stream.started_at,
      broadcasterId: stream.user_id,
      displayName: stream.user_name,
      login: stream.user_login,
      profileImageUrl: user?.profile_image_url,
      offlineBannerUrl: user?.offline_image_url,
    },
  };
}

function offlineTwitchSnapshot(user: TwitchUser): SocialStreamSnapshot {
  return {
    title: `${user.display_name} is offline`,
    displayName: user.display_name,
    login: user.login,
    profileImageUrl: user.profile_image_url,
    offlineBannerUrl: user.offline_image_url,
    broadcasterId: user.id,
  };
}

export async function fetchTwitchVodForStream(
  broadcasterId: string,
  streamId: string,
): Promise<Partial<SocialStreamSnapshot>> {
  const token = await getTwitchToken();
  const data = await fetchJson<{ data: TwitchVideo[] }>(
    `https://api.twitch.tv/helix/videos?user_id=${broadcasterId}&type=archive&first=5`,
    {
      headers: {
        'Client-Id': socialNotifyConfig.twitchClientId,
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const vod = data.data?.find((v) => v.stream_id === streamId) ?? data.data?.[0];
  if (!vod) return {};

  return {
    vodId: vod.id,
    vodUrl: vod.url,
    vodThumbnailUrl: vod.thumbnail_url
      .replace('%{width}', '1280')
      .replace('%{height}', '720'),
    vodDuration: parseTwitchVodDuration(vod.duration),
    thumbnailUrl: vod.thumbnail_url
      .replace('%{width}', '1280')
      .replace('%{height}', '720'),
  };
}

type KickChannel = {
  slug: string;
  user?: { username?: string; profile_pic?: string };
  livestream?: {
    id: number;
    session_title?: string;
    thumbnail?: { src?: string };
    categories?: { name?: string }[];
    viewer_count?: number;
    created_at?: string;
  } | null;
  offline_banner_image?: { src?: string };
};

export async function fetchKickStreamState(slug: string): Promise<StreamStateResult> {
  const target = normalizeTarget(slug);
  const data = await fetchJson<KickChannel>(
    `https://kick.com/api/v2/channels/${encodeURIComponent(target)}`,
  );

  const authorName = data.user?.username ?? target;
  const live = data.livestream;

  if (!live) {
    return {
      live: false,
      snapshot: {
        title: `${authorName} is offline`,
        displayName: authorName,
        login: data.slug ?? target,
        profileImageUrl: data.user?.profile_pic,
        offlineBannerUrl: data.offline_banner_image?.src,
      },
    };
  }

  const category = live.categories?.[0]?.name;
  const thumb = live.thumbnail?.src;

  return {
    live: true,
    streamId: String(live.id),
    startedAt: live.created_at,
    snapshot: {
      title: live.session_title || `${authorName} is live`,
      game: category,
      thumbnailUrl: thumb,
      viewerCount: live.viewer_count,
      startedAt: live.created_at,
      displayName: authorName,
      login: data.slug ?? target,
      profileImageUrl: data.user?.profile_pic,
      offlineBannerUrl: data.offline_banner_image?.src,
    },
  };
}

export function kickOfflineSnapshot(
  previous: SocialStreamSnapshot,
  startedAt?: string,
  endedAt?: string,
): SocialStreamSnapshot {
  const duration =
    startedAt && endedAt
      ? formatStreamDuration(new Date(endedAt).getTime() - new Date(startedAt).getTime())
      : undefined;

  return {
    ...previous,
    title: previous.title || `${previous.displayName ?? previous.login} has ended their stream`,
    vodDuration: duration,
    // Prefer the live stream thumb so offline alerts still show a preview image.
    thumbnailUrl:
      previous.thumbnailUrl ?? previous.vodThumbnailUrl ?? previous.offlineBannerUrl,
    vodThumbnailUrl: previous.vodThumbnailUrl ?? previous.thumbnailUrl,
  };
}

export function snapshotChanged(
  prev: SocialStreamSnapshot | null | undefined,
  next: SocialStreamSnapshot,
): boolean {
  if (!prev) return true;
  return prev.title !== next.title || prev.game !== next.game;
}
