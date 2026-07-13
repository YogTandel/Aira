import {
  buildButtonPanelEditorUI,
  buildChannelConfigUI,
  buildCustomizeMessagesUI,
  buildOpenModeUI,
  buildPanelManagementUI,
  buildPanelTypeUI,
  buildSelectMenuPanelEditorUI,
} from '@/commands/ticket/ui/SetupUI';
import {
  DEFAULT_PANEL_DESCRIPTION,
  DEFAULT_PANEL_TITLE,
  DEFAULT_SYSTEM_MESSAGE,
} from '@/ticket/types';
import { buildNamingModal } from '@/commands/ticket/commands/naming';
import { buildPublicPanelMessage } from '@/commands/ticket/ui/PanelUI';
import {
  buildDeletePanelConfirmUI,
} from '@/commands/ticket/ui/DeletePanelUI';
import {
  countGuildPanels,
  createPanel,
  deletePanel,
  getPanelById,
  getPanelByName,
  listGuildPanels,
  updatePanelOpenMode,
  updatePanelSystemMessage,
} from '@/ticket/db/ticketDb';
import { openTicketFromPanel } from '@/ticket/openTicket';
import { canManageTickets } from '@/ticket/permissions';
import {
  clearSetupSession,
  getSetupSession,
  saveSetupSession,
} from '@/ticket/session';
import { MAX_TICKET_PANELS } from '@/ticket/types';
import { buildSimpleReply, buildSimpleUI } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';
import {
  buildPanelOpenModeSettingsUI,
  buildSettingsUI,
} from '@/commands/ticket/commands/settings';

function avatar(interaction: any) {
  return getBotAvatar(interaction.client, undefined, interaction.guild);
}

async function guard(interaction: any): Promise<boolean> {
  if (!interaction.guild || !interaction.member) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This only works in a server.`, true),
    );
    return false;
  }

  if (!canManageTickets(interaction.member)) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} You need **Manage Server** to manage tickets.`, true),
    );
    return false;
  }

  return true;
}

async function editSetupMessage(interaction: any, container: any) {
  await interaction.deferUpdate();
  await interaction.editReply({
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  });
}

async function loadSession(interaction: any, messageId: string) {
  const session = await getSetupSession(messageId);
  if (!session || session.userId !== interaction.user.id) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This setup session has expired. Run \`/ticket setup\` again.`, true),
    );
    return null;
  }
  return session;
}

export async function handleTicketButton(interaction: any): Promise<boolean> {
  const id = interaction.customId;
  if (!id.startsWith('ticket:')) return false;

  if (id.startsWith('ticket:preview_')) return true;

  const av = avatar(interaction);

  if (id.startsWith('ticket:open:') || id === 'ticket:open_select') {
    const categoryName = id === 'ticket:open_select' ? null : id.slice('ticket:open:'.length);
    if (categoryName) {
      await openTicketFromPanel(interaction, categoryName);
    }
    return true;
  }

  if (id === 'ticket:goto_setup') {
    if (!(await guard(interaction))) return true;
    const panelCount = await countGuildPanels(interaction.guild.id);
    await editSetupMessage(interaction, buildPanelManagementUI(panelCount, av));
    return true;
  }

  if (id === 'ticket:settings_back') {
    if (!(await guard(interaction))) return true;
    const panels = await listGuildPanels(interaction.guild.id);
    await interaction.update({
      components: [buildSettingsUI(panels, av)],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  if (id.startsWith('ticket:edit_panel_system:')) {
    if (!(await guard(interaction))) return true;
    const panelId = id.slice('ticket:edit_panel_system:'.length);
    const panel = await getPanelById(interaction.guild.id, panelId);
    if (!panel) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Panel not found.`, true),
      );
      return true;
    }

    const { buildExistingPanelSystemMessageModal } = await import(
      '@/commands/ticket/handlers/modals'
    );
    await interaction.showModal(
      buildExistingPanelSystemMessageModal(panelId, panel.systemMessage),
    );
    return true;
  }

  if (id.startsWith('ticket:set_open_mode:')) {
    if (!(await guard(interaction))) return true;

    const parts = id.split(':');
    const panelId = parts[2];
    const mode = parts[3] === 'thread' ? 'thread' : 'channel';

    const panel = await getPanelById(interaction.guild.id, panelId);
    if (!panel) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Panel not found.`, true),
      );
      return true;
    }

    await updatePanelOpenMode(interaction.guild.id, panelId, mode);
    const updated = await getPanelById(interaction.guild.id, panelId);
    if (!updated) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Failed to update panel.`, true),
      );
      return true;
    }

    await interaction.update({
      components: [buildPanelOpenModeSettingsUI(updated, av)],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  if (id.startsWith('ticket:delete_panel_confirm:')) {
    if (!(await guard(interaction))) return true;

    const parts = id.split(':');
    const userId = parts[2];
    const panelId = parts[3];
    if (interaction.user.id !== userId) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Only the user who started this can confirm.`, true),
      );
      return true;
    }

    const panel = await getPanelById(interaction.guild.id, panelId);
    if (!panel) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Panel not found. It may have already been deleted.`, true),
      );
      return true;
    }

    await interaction.deferUpdate();

    if (panel.channelId && panel.messageId) {
      const channel = await interaction.guild.channels.fetch(panel.channelId).catch(() => null);
      if (channel?.isTextBased()) {
        const msg = await channel.messages.fetch(panel.messageId).catch(() => null);
        await msg?.delete().catch(() => null);
      }
    }

    await deletePanel(interaction.guild.id, panelId);

    await interaction.editReply({
      components: [
        buildSimpleUI(
          `${icons.tick} Panel **${panel.name?.trim() || panel.title?.trim() || 'Untitled'}** deleted successfully.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  if (id.startsWith('ticket:delete_panel_cancel:')) {
    if (!(await guard(interaction))) return true;

    const userId = id.slice('ticket:delete_panel_cancel:'.length);
    if (interaction.user.id !== userId) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Only the user who started this can cancel.`, true),
      );
      return true;
    }

    await interaction.update({
      components: [buildSimpleUI(`${icons.tick} Panel deletion cancelled.`)],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  if (id === 'ticket:edit_naming') {
    if (!(await guard(interaction))) return true;
    const { getGuildSettings } = await import('@/ticket/db/ticketDb');
    const settings = await getGuildSettings(interaction.guild.id);
    await interaction.showModal(buildNamingModal(settings.namingFormat));
    return true;
  }

  if (!(await guard(interaction))) return true;

  const action = id.slice('ticket:'.length);
  const messageId = interaction.message?.id;
  if (!messageId) return true;

  if (action === 'setup_panel') {
    const panelCount = await countGuildPanels(interaction.guild.id);
    if (panelCount >= MAX_TICKET_PANELS) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} Maximum **${MAX_TICKET_PANELS}** panels per server.`,
          true,
        ),
      );
      return true;
    }

    await editSetupMessage(interaction, buildPanelTypeUI(av));
    return true;
  }

  if (action === 'panel_type_button') {
    await saveSetupSession(messageId, {
      guildId: interaction.guild.id,
      userId: interaction.user.id,
      step: 'open_mode',
      panelType: 'button',
      items: [],
    });
    await editSetupMessage(interaction, buildOpenModeUI(av));
    return true;
  }

  if (action === 'panel_type_select') {
    await saveSetupSession(messageId, {
      guildId: interaction.guild.id,
      userId: interaction.user.id,
      step: 'open_mode',
      panelType: 'select',
      items: [],
    });
    await editSetupMessage(interaction, buildOpenModeUI(av));
    return true;
  }

  const session = await loadSession(interaction, messageId);
  if (!session) return true;

  if (action === 'open_mode_thread' || action === 'open_mode_channel') {
    session.openMode = action === 'open_mode_thread' ? 'thread' : 'channel';
    session.step = session.panelType === 'button' ? 'button_editor' : 'select_editor';
    await saveSetupSession(messageId, session);
    const ui =
      session.panelType === 'button' ?
        buildButtonPanelEditorUI(session.items, av)
      : buildSelectMenuPanelEditorUI(session.items, av);
    await editSetupMessage(interaction, ui);
    return true;
  }

  if (action === 'set_panel_name') {
    const { buildPanelNameModal } = await import('@/commands/ticket/handlers/modals');
    await interaction.showModal(buildPanelNameModal(messageId, session));
    return true;
  }

  if (action === 'add_button' || action === 'add_option') {
    const { buildAddItemModal } = await import('@/commands/ticket/handlers/modals');
    const kind = action === 'add_button' ? 'button' : 'option';
    await interaction.showModal(buildAddItemModal(messageId, kind));
    return true;
  }

  if (action === 'remove_button' || action === 'remove_option') {
    session.items.pop();
    await saveSetupSession(messageId, session);
    const ui =
      session.panelType === 'button' ?
        buildButtonPanelEditorUI(session.items, av)
      : buildSelectMenuPanelEditorUI(session.items, av);
    await editSetupMessage(interaction, ui);
    return true;
  }

  if (action === 'continue_button' || action === 'continue_select') {
    session.step = 'channel_config';
    await saveSetupSession(messageId, session);
    await editSetupMessage(interaction, buildChannelConfigUI(session, av));
    return true;
  }

  if (action === 'continue_message_editor') {
    session.step = 'message_editor';
    await saveSetupSession(messageId, session);
    await editSetupMessage(interaction, buildCustomizeMessagesUI(session, av));
    return true;
  }

  if (action === 'edit_panel_message') {
    const { buildPanelMessageModal } = await import('@/commands/ticket/handlers/modals');
    await interaction.showModal(buildPanelMessageModal(messageId, session));
    return true;
  }

  if (action === 'edit_system_message') {
    const { buildSystemMessageModal } = await import('@/commands/ticket/handlers/modals');
    await interaction.showModal(buildSystemMessageModal(messageId, session));
    return true;
  }

  if (action === 'send_panel' || action === 'publish_panel') {
    if (!session.panelChannelId) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Panel channel not configured.`, true),
      );
      return true;
    }

    const panelName = session.panelName?.trim();
    if (!panelName) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Set a **panel name** before publishing.`, true),
      );
      return true;
    }

    if (session.openMode !== 'thread' && !session.ticketCategoryId) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} Ticket category is required when opening as channels.`,
          true,
        ),
      );
      return true;
    }

    const nameTaken = await getPanelByName(interaction.guild.id, panelName);
    if (nameTaken) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} Panel name \`${panelName}\` is already used. Pick another.`,
          true,
        ),
      );
      return true;
    }

    await interaction.deferUpdate();

    const channel = await interaction.guild.channels
      .fetch(session.panelChannelId)
      .catch(() => null);
    if (!channel?.isTextBased()) {
      await interaction.followUp(
        buildSimpleReply(`${icons.cross} Invalid panel channel.`, true),
      );
      return true;
    }

    const title = session.panelTitle ?? DEFAULT_PANEL_TITLE;
    const description = session.panelDescription ?? DEFAULT_PANEL_DESCRIPTION;
    const systemMessage = session.systemMessage ?? DEFAULT_SYSTEM_MESSAGE;
    const panelImageUrl = session.panelImageUrl?.trim() || undefined;
    const openMode = session.openMode === 'thread' ? 'thread' : 'channel';

    let panelMsg;
    try {
      const payload = buildPublicPanelMessage(
        session.panelType,
        session.items,
        title,
        description,
        panelImageUrl,
        `${interaction.guild.name} Tickets`,
      );
      panelMsg = await channel.send(payload);
    } catch (err: any) {
      await interaction.followUp(
        buildSimpleReply(
          `${icons.cross} Failed to send panel: ${err?.message ?? 'Unknown error'}`,
          true,
        ),
      );
      return true;
    }

    await createPanel({
      guildId: interaction.guild.id,
      name: panelName,
      panelType: session.panelType,
      openMode,
      channelId: channel.id,
      messageId: panelMsg.id,
      ticketCategoryId: session.ticketCategoryId,
      transcriptChannelId: session.transcriptChannelId,
      logChannelId: session.logChannelId,
      supportRoleIds: session.supportRoleIds,
      title,
      description,
      panelImageUrl,
      systemMessage,
      createdBy: interaction.user.id,
      items: session.items,
    });

    await clearSetupSession(messageId);

    const panelCount = await countGuildPanels(interaction.guild.id);
    await interaction.editReply({
      components: [buildPanelManagementUI(panelCount, av)],
      flags: MessageFlags.IsComponentsV2,
    });

    await interaction.followUp(
      buildSimpleReply(
        `${icons.tick} Panel **${panelName}** sent to <#${channel.id}> (${openMode}s) with **${session.items.length}** categor${session.items.length === 1 ? 'y' : 'ies'}.`,
        true,
      ),
    );
    return true;
  }

  return false;
}

export async function handleTicketConfigSelect(interaction: any): Promise<boolean> {
  const id = interaction.customId;
  if (!id.startsWith('ticket:cfg_')) return false;

  if (!(await guard(interaction))) return true;

  const messageId = interaction.message?.id;
  if (!messageId) return true;

  const session = await loadSession(interaction, messageId);
  if (!session) return true;

  const value = interaction.values[0];

  if (id === 'ticket:cfg_panel_channel') session.panelChannelId = value;
  if (id === 'ticket:cfg_ticket_category') session.ticketCategoryId = value;
  if (id === 'ticket:cfg_transcript_channel') session.transcriptChannelId = value;
  if (id === 'ticket:cfg_log_channel') session.logChannelId = value;

  await saveSetupSession(messageId, session);

  const av = avatar(interaction);
  await editSetupMessage(interaction, buildChannelConfigUI(session, av));
  return true;
}

export async function handleTicketRoleSelect(interaction: any): Promise<boolean> {
  if (interaction.customId !== 'ticket:cfg_support_roles') return false;

  if (!(await guard(interaction))) return true;

  const messageId = interaction.message?.id;
  if (!messageId) return true;

  const session = await loadSession(interaction, messageId);
  if (!session) return true;

  session.supportRoleIds = interaction.values;
  await saveSetupSession(messageId, session);

  const av = avatar(interaction);
  await editSetupMessage(interaction, buildChannelConfigUI(session, av));
  return true;
}

export async function handleTicketSelect(interaction: any): Promise<boolean> {
  if (interaction.customId?.startsWith('ticket:rating:')) {
    const stars = Number(interaction.values?.[0] ?? 0);
    if (!Number.isFinite(stars) || stars < 1 || stars > 5) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Invalid rating.`, true),
      );
      return true;
    }

    const { buildTicketRatingThanksPayload } = await import('@/ticket/ui/TranscriptUI');
    await interaction.update(buildTicketRatingThanksPayload(stars));
    return true;
  }

  if (interaction.customId?.startsWith('ticket:resend_panel_select:')) {
    const { handleResendPanelSelect } = await import('@/commands/ticket/commands/panel');
    return handleResendPanelSelect(interaction);
  }

  if (interaction.customId === 'ticket:settings_pick_panel') {
    if (!(await guard(interaction))) return true;

    const panelId = interaction.values[0];
    const panel = await getPanelById(interaction.guild.id, panelId);
    if (!panel) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Panel not found.`, true),
      );
      return true;
    }

    const av = avatar(interaction);
    await interaction.update({
      components: [buildPanelOpenModeSettingsUI(panel, av)],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  if (interaction.customId?.startsWith('ticket:select_delete_panel:')) {
    if (!(await guard(interaction))) return true;

    const userId = interaction.customId.slice('ticket:select_delete_panel:'.length);
    if (interaction.user.id !== userId) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Only the user who started this can select a panel.`, true),
      );
      return true;
    }

    const panelId = interaction.values[0];
    const panel = await getPanelById(interaction.guild.id, panelId);
    if (!panel) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Panel not found.`, true),
      );
      return true;
    }

    const av = avatar(interaction);
    await interaction.update({
      components: [buildDeletePanelConfirmUI(panel, av, interaction.user.id)],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  if (interaction.customId === 'ticket:open_select') {
    const categoryName = interaction.values[0];
    await openTicketFromPanel(interaction, categoryName);
    return true;
  }

  if (interaction.isChannelSelectMenu?.() && interaction.customId.startsWith('ticket:cfg_')) {
    return handleTicketConfigSelect(interaction);
  }

  if (interaction.isRoleSelectMenu?.()) {
    return handleTicketRoleSelect(interaction);
  }

  return false;
}
