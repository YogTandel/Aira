import type { TicketItemDraft } from '@/ticket/types';

type NamingContext = {
  number: number;
  username: string;
  category: string;
  userId: string;
};

export function formatTicketChannelName(format: string, ctx: NamingContext) {
  const raw = format
    .replace(/\{number\}/gi, String(ctx.number))
    .replace(/\{username\}/gi, ctx.username)
    .replace(/\{category\}/gi, ctx.category)
    .replace(/\{userid\}/gi, ctx.userId);

  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

export function findPanelItem(
  items: Array<
    | TicketItemDraft
    | {
        categoryName: string;
        label: string;
        customMessage?: string | null;
        imageUrl?: string | null;
        emoji?: string | null;
        description?: string | null;
      }
  >,
  categoryName: string,
) {
  return items.find((i) => i.categoryName === categoryName) ?? null;
}
