import type { NotifyPlatform } from '@/social/notify/db';

export type NotifyEventKind = 'live' | 'premiere' | 'upload' | 'short' | 'tweet' | 'post';

export type NotifyContent = {
  kind: NotifyEventKind;
  platform: NotifyPlatform;
  target: string;
  contentId: string;
  title: string;
  description?: string;
  originalUrl: string;
  thumbnailUrl?: string;
  authorName?: string;
  authorIconUrl?: string;
  isLive?: boolean;
  /** Instagram Graph media_type (IMAGE / VIDEO / CAROUSEL_ALBUM). */
  mediaType?: string;
  mediaUrl?: string;
  /** ISO timestamp from Instagram Graph. */
  postedAt?: string;
};

export type FetchResult = {
  contents: NotifyContent[];
  live: boolean;
};
