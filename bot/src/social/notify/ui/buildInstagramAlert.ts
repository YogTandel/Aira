import type { SocialStreamSettings } from '@/db/schema';
import { rewriteUrl } from '@/social/embed/rewrite';
import {
  applyPostTemplate,
  type PostTemplateVars,
} from '@/social/notify/stream/messageTemplate';
import type { NotifyContent } from '@/social/notify/types';

function fixedUrlFor(originalUrl: string): string {
  return rewriteUrl(originalUrl)?.fixedUrl ?? originalUrl;
}

function postTemplateVars(content: NotifyContent, linkUrl: string): PostTemplateVars {
  return {
    name: content.authorName ?? content.target,
    url: linkUrl,
    title: content.title,
    caption: content.description,
  };
}

function resolvePostMessage(settings?: SocialStreamSettings | null): string {
  return settings?.postMessage?.trim() || settings?.liveMessage?.trim() || '{{name}} posted on Instagram!';
}

export function buildInstagramAlertPayload(
  content: NotifyContent,
  settings?: SocialStreamSettings | null,
) {
  const linkUrl = fixedUrlFor(content.originalUrl);
  const messageText = applyPostTemplate(
    resolvePostMessage(settings),
    postTemplateVars(content, linkUrl),
  );

  let roleMention = '';
  if (settings?.pingRoleId) {
    roleMention = `<@&${settings.pingRoleId}> `;
  }

  return {
    content: `${roleMention}${messageText}\n${linkUrl}`.trim(),
    allowedMentions: settings?.pingRoleId ? { roles: [settings.pingRoleId] } : { parse: [] },
  };
}
