import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

const EMBED_COLOR = 0x5865f2;

export function buildTicketWelcomeMessage(opts: {
  openerId: string;
  supportRoleIds: string[];
  categoryLabel: string;
  categoryEmoji?: string;
  body: string;
  ticketName: string;
  channelId: string;
}) {
  const mentions = [
    `<@${opts.openerId}>`,
    ...opts.supportRoleIds.map((id) => `<@&${id}>`),
  ].join(' ');

  const title = `${opts.categoryEmoji ? `${opts.categoryEmoji} ` : ''}${opts.categoryLabel}`.slice(
    0,
    256,
  );

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle(title)
    .setDescription(opts.body.slice(0, 4096))
    .setFooter({ text: opts.ticketName.slice(0, 2048) });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket:close_btn:${opts.channelId}`)
      .setLabel('🔒 Close Ticket')
      .setStyle(ButtonStyle.Danger),
  );

  return {
    content: mentions,
    embeds: [embed],
    components: [row],
    allowedMentions: {
      users: [opts.openerId],
      roles: opts.supportRoleIds,
    },
  };
}

export function buildClosedTicketControls(channelId: string) {
  const embed = new EmbedBuilder()
    .setColor(0xfee75c)
    .setTitle('Ticket Closed')
    .setDescription(
      'This ticket is closed. Staff can delete it with the button below.',
    );

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket:delete_btn:${channelId}`)
      .setLabel('🗑️ Delete Ticket')
      .setStyle(ButtonStyle.Danger),
  );

  return { embeds: [embed], components: [row] };
}

export function buildDeleteConfirmControls(channelId: string) {
  const embed = new EmbedBuilder()
    .setColor(0xed4245)
    .setTitle('Confirm Delete')
    .setDescription(
      'This will permanently delete the ticket channel/thread. Are you sure?',
    );

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket:delete_confirm:${channelId}`)
      .setLabel('Yes, Delete')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`ticket:delete_cancel:${channelId}`)
      .setLabel('Cancel')
      .setStyle(ButtonStyle.Secondary),
  );

  return { embeds: [embed], components: [row], ephemeral: true };
}
