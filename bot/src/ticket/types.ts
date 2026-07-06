export const MAX_TICKET_PANELS = 2;
export const MAX_PANEL_ITEMS = 3;

export type TicketPanelType = 'button' | 'select';

export type TicketItemDraft = {
  label: string;
  emoji?: string;
  description?: string;
  categoryName: string;
  customMessage?: string;
  imageUrl?: string;
};

export type TicketSetupSession = {
  guildId: string;
  userId: string;
  step:
    | 'type'
    | 'button_editor'
    | 'select_editor'
    | 'channel_config'
    | 'message_editor'
    | 'post_channel';
  panelType: TicketPanelType;
  items: TicketItemDraft[];
  panelChannelId?: string;
  ticketCategoryId?: string;
  transcriptChannelId?: string;
  logChannelId?: string;
  supportRoleIds?: string[];
  panelTitle?: string;
  panelDescription?: string;
  panelImageUrl?: string;
  systemMessage?: string;
  panelMessageCustomized?: boolean;
  systemMessageCustomized?: boolean;
};

export type TicketStatus = 'open' | 'closed';

export type TicketRecord = {
  id: string;
  guildId: string;
  channelId: string;
  openerId: string;
  categoryName: string;
  panelId?: string | null;
  status: TicketStatus;
  openedAt: string;
  closedAt?: string | null;
  closedBy?: string | null;
};

export const DEFAULT_NAMING_FORMAT = 'ticket-{number}';

export const DEFAULT_PANEL_TITLE = 'Support Tickets';
export const DEFAULT_PANEL_DESCRIPTION = 'Click below to open a ticket with our team.';
export const DEFAULT_SYSTEM_MESSAGE =
  'Welcome! Support will be with you shortly.';
