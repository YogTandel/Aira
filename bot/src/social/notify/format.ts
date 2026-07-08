export const EMBED_TITLE_MAX = 256;

export function truncateEmbedTitle(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (trimmed.length <= EMBED_TITLE_MAX) return trimmed;
  return `${trimmed.slice(0, EMBED_TITLE_MAX - 3)}...`;
}

export function splitEmbedText(text: string): { title: string; description?: string } {
  const trimmed = text.trim();
  if (!trimmed) return { title: '' };
  if (trimmed.length <= EMBED_TITLE_MAX) return { title: trimmed };
  return {
    title: truncateEmbedTitle(trimmed),
    description: trimmed.length > 4096 ? `${trimmed.slice(0, 4093)}...` : trimmed,
  };
}

export function unescapeJsonString(value: string): string {
  return value.replace(/\\u0026/g, '&').replace(/\\n/g, '\n').replace(/\\\//g, '/');
}
