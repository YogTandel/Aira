import type { FixedLink } from '@/social/embed/rewrite';

/** FixTweetBot-style: original/author links suppressed with <>, only fixer URL unfurls. */
export function renderFixedLinkContent(links: FixedLink[]): string {
  return links
    .map((link) => {
      const parts: string[] = [`[${link.label}](<${link.originalUrl}>)`];
      if (link.authorUrl && link.authorLabel) {
        parts.push(`[@${link.authorLabel}](<${link.authorUrl}>)`);
      }
      parts.push(`[${link.fixerName}](${link.fixedUrl})`);
      return parts.join(' • ');
    })
    .join('\n');
}

/** Fallback when labeled content fails to unfurl — one bare fixer URL per line. */
export function renderBareFixerUrls(links: FixedLink[]): string {
  return links.map((link) => link.fixedUrl).join('\n');
}
