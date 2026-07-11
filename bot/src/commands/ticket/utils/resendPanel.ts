import {
  buildPublicPanelMessage,
  mapPanelItemsToDrafts,
} from '@/commands/ticket/ui/PanelUI';
import {
  getPanelById,
  getPanelItems,
  updatePanelMessage,
} from '@/ticket/db/ticketDb';
import type { TicketPanelType } from '@/ticket/types';

/**
 * Delete the existing panel message (if any), send a fresh embed+components
 * panel, and store the new message id.
 */
export async function resendTicketPanel(opts: {
  guild: any;
  panelId: string;
  /** Override channel; defaults to panel.channelId */
  channelId?: string | null;
  footerText?: string;
}) {
  const panel = await getPanelById(opts.guild.id, opts.panelId);
  if (!panel) {
    throw new Error('Panel not found.');
  }

  const channelId = opts.channelId || panel.channelId;
  if (!channelId) {
    throw new Error('Panel has no channel configured. Set a panel channel in setup first.');
  }

  const channel = await opts.guild.channels.fetch(channelId).catch(() => null);
  if (!channel?.isTextBased?.() || !('send' in channel)) {
    throw new Error('Panel channel is invalid or not a text channel.');
  }

  // Remove old message if it still exists
  if (panel.messageId && panel.channelId) {
    try {
      const oldChannel =
        panel.channelId === channelId
          ? channel
          : await opts.guild.channels.fetch(panel.channelId).catch(() => null);
      if (oldChannel?.messages) {
        const oldMsg = await oldChannel.messages.fetch(panel.messageId).catch(() => null);
        await oldMsg?.delete().catch(() => null);
      }
    } catch {
      // message already gone
    }
  }

  const items = mapPanelItemsToDrafts(await getPanelItems(panel.id));
  if (!items.length) {
    throw new Error('Panel has no categories. Add items in setup before sending.');
  }

  const payload = buildPublicPanelMessage(
    (panel.panelType as TicketPanelType) || 'select',
    items,
    panel.title || 'Support Tickets',
    panel.description || 'Click below to open a ticket with our team.',
    panel.panelImageUrl || undefined,
    opts.footerText || `${opts.guild.name} Tickets`,
  );

  const sent = await channel.send(payload);

  await updatePanelMessage(opts.guild.id, panel.id, {
    channelId: channel.id,
    messageId: sent.id,
  });

  return { panel, channel, message: sent };
}
