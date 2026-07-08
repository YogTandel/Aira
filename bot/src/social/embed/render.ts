import type { FixedLink } from '@/social/embed/rewrite';

export function renderFixedLinkContent(links: FixedLink[]): string {
  const lines: string[] = [];

  for (const link of links) {
    const parts: string[] = [`[${link.label}](<${link.originalUrl}>)`];
    if (link.authorUrl && link.authorLabel) {
      parts.push(`[@${link.authorLabel}](<${link.authorUrl}>)`);
    }
    parts.push(`[${link.fixerName}](${link.fixedUrl})`);
    lines.push(parts.join(' • '));
    lines.push(link.fixedUrl);
  }

  return lines.join('\n');
}
