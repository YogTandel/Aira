export const MAX_TICKET_PANELS = 10;
export const MAX_PANEL_ITEMS = 5;

export type TicketPanelType = 'button' | 'select';
export type TicketOpenMode = 'channel' | 'thread';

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
    | 'open_mode'
    | 'button_editor'
    | 'select_editor'
    | 'channel_config'
    | 'message_editor'
    | 'post_channel';
  panelType: TicketPanelType;
  openMode?: TicketOpenMode;
  panelName?: string;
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
  '📌 Please provide the following information to help us address your request:\n- Briefly describe your question or issue.\n- Any relevant details that will help us assist you.';
