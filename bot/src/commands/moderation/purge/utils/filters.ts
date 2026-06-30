const INVITE_REGEX =
  /(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/[a-z0-9-]+/i;

const LINK_REGEX = /https?:\/\/[^\s<]+/i;

const IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
  'image/apng',
]);

export type PurgeType =
  | 'bots'
  | 'embeds'
  | 'humans'
  | 'images'
  | 'invites'
  | 'links'
  | 'mentions'
  | 'normal';

export type PurgeFilterOptions = {
  type: PurgeType;
  userId?: string;
  match?: string;
  startsWith?: string;
  endsWith?: string;
  not?: string;
};

export function messageHasImage(msg: any) {
  if (msg.attachments?.some((a: any) => IMAGE_TYPES.has(a.contentType ?? ''))) return true;
  if (msg.embeds?.some((e: any) => e.image || e.thumbnail)) return true;
  if (msg.stickers?.size > 0) return true;
  return false;
}

export function matchesPurgeType(msg: any, options: PurgeFilterOptions) {
  const content = msg.content ?? '';

  if (options.userId && msg.author?.id !== options.userId) return false;

  switch (options.type) {
    case 'bots':
      return Boolean(msg.author?.bot);
    case 'humans':
      return !msg.author?.bot;
    case 'embeds':
      return (msg.embeds?.length ?? 0) > 0;
    case 'images':
      return messageHasImage(msg);
    case 'invites':
      return INVITE_REGEX.test(content);
    case 'links':
      return LINK_REGEX.test(content);
    case 'mentions':
      return (
        (msg.mentions?.users?.size ?? 0) > 0 ||
        (msg.mentions?.roles?.size ?? 0) > 0 ||
        Boolean(msg.mentions?.everyone)
      );
    case 'normal':
      if (options.match && !content.toLowerCase().includes(options.match.toLowerCase())) {
        return false;
      }
      if (options.startsWith && !content.toLowerCase().startsWith(options.startsWith.toLowerCase())) {
        return false;
      }
      if (options.endsWith && !content.toLowerCase().endsWith(options.endsWith.toLowerCase())) {
        return false;
      }
      if (options.not && content.toLowerCase().includes(options.not.toLowerCase())) {
        return false;
      }
      return true;
    default:
      return false;
  }
}

export const PURGE_TYPE_LABELS: Record<PurgeType, string> = {
  bots: 'Bot Messages',
  embeds: 'Messages with Embeds',
  humans: 'Human Messages',
  images: 'Messages with Images',
  invites: 'Messages with Invites',
  links: 'Messages with Links',
  mentions: 'Messages with Mentions',
  normal: 'Filtered Messages',
};
