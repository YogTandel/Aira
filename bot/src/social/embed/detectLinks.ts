import { extractRawUrls } from '@/social/embed/platforms';
import { rewriteUrls, type FixedLink } from '@/social/embed/rewrite';

const CODE_BLOCK = /```[\s\S]*?```/g;
const INLINE_CODE = /`[^`\n]+`/g;

export function stripCodeRegions(content: string): string {
  return content.replace(CODE_BLOCK, '').replace(INLINE_CODE, '');
}

export function hasFxIgnore(content: string): boolean {
  return /\bfxignore\b/i.test(content);
}

export function findFixableLinks(content: string): FixedLink[] {
  if (hasFxIgnore(content)) return [];
  const stripped = stripCodeRegions(content);
  const urls = extractRawUrls(stripped);
  return rewriteUrls(urls);
}
