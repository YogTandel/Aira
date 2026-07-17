import type { GreetingMessageConfig } from '@/lib/dashboardApi';

export type GreetingPreviewContext = {
  serverName: string;
  serverIconUrl: string | null;
  memberCount: number;
};

const SAMPLE = {
  username: 'NewMember',
  displayName: 'NewMember',
  userId: '123456789012345678',
  avatarUrl: 'https://cdn.discordapp.com/embed/avatars/3.png',
};

export function parseGreetingPreviewText(
  text: string | null | undefined,
  ctx: GreetingPreviewContext,
) {
  if (!text) return '';
  const mention = `<@${SAMPLE.userId}>`;
  return text
    .replaceAll(/\\n/g, '\n')
    .replaceAll('{mention}', mention)
    .replaceAll('{user}', mention)
    .replaceAll('{user_name}', SAMPLE.username)
    .replaceAll('{user_display}', SAMPLE.displayName)
    .replaceAll('{user_id}', SAMPLE.userId)
    .replaceAll('{user_avatar}', SAMPLE.avatarUrl)
    .replaceAll('{avatar}', SAMPLE.avatarUrl)
    .replaceAll('{server}', ctx.serverName)
    .replaceAll('{server_name}', ctx.serverName)
    .replaceAll('{count}', String(ctx.memberCount))
    .replaceAll('{member_count}', String(ctx.memberCount))
    .replaceAll('{server_memberCount}', String(ctx.memberCount))
    .replaceAll('{server_icon}', ctx.serverIconUrl ?? SAMPLE.avatarUrl)
    .replaceAll('{user_created:at}', '2 years ago')
    .replaceAll('{joindate}', 'Friday, July 17, 2026');
}

export function resolvePreviewUrl(
  value: string | null | undefined,
  ctx: GreetingPreviewContext,
) {
  const parsed = parseGreetingPreviewText(value, ctx);
  if (!parsed) return null;
  if (parsed.startsWith('http://') || parsed.startsWith('https://')) return parsed;
  return null;
}

export function isHexColor(value: string | null | undefined) {
  return Boolean(value && /^#[0-9A-F]{6}$/i.test(value));
}

export function hasPreviewContent(config: GreetingMessageConfig, ctx: GreetingPreviewContext) {
  if (config.type === 'simple') {
    return Boolean(parseGreetingPreviewText(config.content, ctx).trim());
  }
  if (config.type === 'container') {
    return Boolean(
      parseGreetingPreviewText(config.title, ctx) ||
        parseGreetingPreviewText(config.description, ctx) ||
        parseGreetingPreviewText(config.content, ctx),
    );
  }
  return Boolean(
    parseGreetingPreviewText(config.content, ctx) ||
      parseGreetingPreviewText(config.title, ctx) ||
      parseGreetingPreviewText(config.description, ctx) ||
      parseGreetingPreviewText(config.footer, ctx) ||
      resolvePreviewUrl(config.thumbnail, ctx) ||
      resolvePreviewUrl(config.image, ctx),
  );
}

export { SAMPLE as GREETING_PREVIEW_SAMPLE };
