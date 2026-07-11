import { EmbedBuilder } from 'discord.js';

import { getPanelById } from '@/ticket/db/ticketDb';

export type TicketLogEvent = 'open' | 'close' | 'delete';

function parseSupportRoles(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function sendTicketLog(opts: {
  guild: any;
  panelId?: string | null;
  logChannelId?: string | null;
  event: TicketLogEvent;
  ticketChannel: any;
  openerId: string;
  categoryName: string;
  actorId?: string;
  extra?: string;
}) {
  let logChannelId = opts.logChannelId ?? null;
  if (!logChannelId && opts.panelId) {
    const panel = await getPanelById(opts.guild.id, opts.panelId);
    logChannelId = panel?.logChannelId ?? null;
  }
  if (!logChannelId) return;

  const channel = await opts.guild.channels.fetch(logChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return;

  const titles: Record<TicketLogEvent, string> = {
    open: '🎫 Ticket Opened',
    close: '🔒 Ticket Closed',
    delete: '🗑️ Ticket Deleted',
  };
  const colors: Record<TicketLogEvent, number> = {
    open: 0x57f287,
    close: 0xfee75c,
    delete: 0xed4245,
  };

  const embed = new EmbedBuilder()
    .setColor(colors[opts.event])
    .setTitle(titles[opts.event])
    .addFields(
      { name: 'Ticket', value: `${opts.ticketChannel}`, inline: true },
      { name: 'Category', value: opts.categoryName || '—', inline: true },
      { name: 'Opener', value: `<@${opts.openerId}>`, inline: true },
    )
    .setTimestamp();

  if (opts.actorId) {
    embed.addFields({ name: 'By', value: `<@${opts.actorId}>`, inline: true });
  }
  if (opts.extra) {
    embed.setDescription(opts.extra);
  }

  await channel.send({ embeds: [embed] }).catch(() => null);
}

export { parseSupportRoles };
