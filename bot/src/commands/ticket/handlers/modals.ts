import {
  ActionRowBuilder,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { getSetupSession, saveSetupSession } from '@/ticket/session';
import { handleNamingModal } from '@/commands/ticket/commands/naming';
import { MAX_PANEL_ITEMS } from '@/ticket/types';
import {
  buildButtonPanelEditorUI,
  buildCustomizeMessagesUI,
  buildSelectMenuPanelEditorUI,
} from '@/commands/ticket/ui/SetupUI';
import {
  DEFAULT_PANEL_DESCRIPTION,
  DEFAULT_PANEL_TITLE,
  DEFAULT_SYSTEM_MESSAGE,
} from '@/ticket/types';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';

function slugCategory(name: string) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'ticket';
}

function buildOptionModal(messageId: string) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_add:option:${messageId}`)
    .setTitle('Configure Option')
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('option_name')
          .setLabel('Option Name')
          .setPlaceholder('e.g. General Support')
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(100),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('emoji')
          .setLabel('Emoji (optional)')
          .setPlaceholder('e.g. 🎫 or Emoji Id or Markdown')
          .setStyle(TextInputStyle.Short)
          .setRequired(false)
          .setMaxLength(64),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('description')
          .setLabel('Description')
          .setPlaceholder('Brief description of this option')
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(100),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('custom_message')
          .setLabel('Custom Message (optional)')
          .setPlaceholder('Custom message when this option is selected')
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(false)
          .setMaxLength(500),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('image_url')
          .setLabel('Image URL (optional)')
          .setPlaceholder('https://example.com/image.png')
          .setStyle(TextInputStyle.Short)
          .setRequired(false)
          .setMaxLength(512),
      ),
    );
}

function buildButtonModal(messageId: string) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_add:button:${messageId}`)
    .setTitle('Configure Button')
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('button_name')
          .setLabel('Button Name')
          .setPlaceholder('e.g. General Support')
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(80),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('emoji')
          .setLabel('Emoji (optional)')
          .setPlaceholder('e.g. 🎫 or Emoji Id or Markdown')
          .setStyle(TextInputStyle.Short)
          .setRequired(false)
          .setMaxLength(64),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('custom_message')
          .setLabel('Custom Message (optional)')
          .setPlaceholder('Custom message when this button is clicked')
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(false)
          .setMaxLength(500),
      ),
    );
}

export function buildAddItemModal(messageId: string, kind: 'button' | 'option') {
  return kind === 'option' ? buildOptionModal(messageId) : buildButtonModal(messageId);
}

export function buildPanelMessageModal(
  messageId: string,
  session: { panelTitle?: string; panelDescription?: string; panelImageUrl?: string },
) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_panel_message:${messageId}`)
    .setTitle('Edit Panel Message')
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('panel_title')
          .setLabel('Panel title')
          .setPlaceholder(DEFAULT_PANEL_TITLE)
          .setValue(session.panelTitle ?? DEFAULT_PANEL_TITLE)
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(100),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('panel_description')
          .setLabel('Panel description')
          .setPlaceholder(DEFAULT_PANEL_DESCRIPTION)
          .setValue(session.panelDescription ?? DEFAULT_PANEL_DESCRIPTION)
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)
          .setMaxLength(500),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('panel_image_url')
          .setLabel('Image URL (optional)')
          .setPlaceholder('https://example.com/banner.png')
          .setValue(session.panelImageUrl ?? '')
          .setStyle(TextInputStyle.Short)
          .setRequired(false)
          .setMaxLength(512),
      ),
    );
}

export function buildSystemMessageModal(
  messageId: string,
  session: { systemMessage?: string },
) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_system_message:${messageId}`)
    .setTitle('Edit System Message')
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('system_message')
          .setLabel('System message')
          .setPlaceholder(DEFAULT_SYSTEM_MESSAGE)
          .setValue(session.systemMessage ?? DEFAULT_SYSTEM_MESSAGE)
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)
          .setMaxLength(1000),
      ),
    );
}

export async function handleTicketModal(interaction: any): Promise<boolean> {
  if (await handleNamingModal(interaction)) return true;

  const id = interaction.customId;

  if (id.startsWith('ticket:modal_panel_message:')) {
    const messageId = id.slice('ticket:modal_panel_message:'.length);
    if (!messageId || !interaction.guild) return true;

    const session = await getSetupSession(messageId);
    if (!session || session.userId !== interaction.user.id) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Setup session expired. Run \`/ticket setup\` again.`, true),
      );
      return true;
    }

    session.panelTitle = interaction.fields.getTextInputValue('panel_title').trim();
    session.panelDescription = interaction.fields.getTextInputValue('panel_description').trim();
    const imageUrl = interaction.fields.getTextInputValue('panel_image_url')?.trim() || undefined;
    if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Image URL must start with \`http://\` or \`https://\`.`, true),
      );
      return true;
    }
    session.panelImageUrl = imageUrl;
    session.panelMessageCustomized = true;
    await saveSetupSession(messageId, session);

    const av = getBotAvatar(interaction.client, undefined, interaction.guild);
    const channel = interaction.channel;
    const message = await channel?.messages?.fetch(messageId).catch(() => null);
    if (message?.editable) {
      await message.edit({
        components: [buildCustomizeMessagesUI(session, av)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await interaction.reply(
      buildSimpleReply(`${icons.tick} Panel message updated.`, true),
    );
    return true;
  }

  if (id.startsWith('ticket:modal_system_message:')) {
    const messageId = id.slice('ticket:modal_system_message:'.length);
    if (!messageId || !interaction.guild) return true;

    const session = await getSetupSession(messageId);
    if (!session || session.userId !== interaction.user.id) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Setup session expired. Run \`/ticket setup\` again.`, true),
      );
      return true;
    }

    session.systemMessage = interaction.fields.getTextInputValue('system_message').trim();
    session.systemMessageCustomized = true;
    await saveSetupSession(messageId, session);

    const av = getBotAvatar(interaction.client, undefined, interaction.guild);
    const channel = interaction.channel;
    const message = await channel?.messages?.fetch(messageId).catch(() => null);
    if (message?.editable) {
      await message.edit({
        components: [buildCustomizeMessagesUI(session, av)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await interaction.reply(
      buildSimpleReply(`${icons.tick} System message updated.`, true),
    );
    return true;
  }

  if (!id.startsWith('ticket:modal_add:')) return false;

  const [, , kind, messageId] = id.split(':');
  if (!messageId || !interaction.guild) return true;

  const session = await getSetupSession(messageId);
  if (!session || session.userId !== interaction.user.id) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Setup session expired. Run \`/ticket setup\` again.`, true),
    );
    return true;
  }

  if (session.items.length >= MAX_PANEL_ITEMS) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Maximum **${MAX_PANEL_ITEMS}** items per panel.`, true),
    );
    return true;
  }

  let label: string;
  let description: string | undefined;
  let customMessage: string | undefined;
  let imageUrl: string | undefined;
  const emoji = interaction.fields.getTextInputValue('emoji')?.trim() || undefined;

  if (kind === 'option') {
    label = interaction.fields.getTextInputValue('option_name').trim();
    description = interaction.fields.getTextInputValue('description').trim();
    customMessage = interaction.fields.getTextInputValue('custom_message')?.trim() || undefined;
    imageUrl = interaction.fields.getTextInputValue('image_url')?.trim() || undefined;

    if (!label || !description) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Option name and description are required.`, true),
      );
      return true;
    }

    if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Image URL must start with \`http://\` or \`https://\`.`, true),
      );
      return true;
    }
  } else {
    label = interaction.fields.getTextInputValue('button_name').trim();
    customMessage = interaction.fields.getTextInputValue('custom_message')?.trim() || undefined;

    if (!label) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Button name is required.`, true),
      );
      return true;
    }
  }

  const categoryName = slugCategory(label);

  session.items.push({ label, categoryName, emoji, description, customMessage, imageUrl });
  await saveSetupSession(messageId, session);

  const av = getBotAvatar(interaction.client, undefined, interaction.guild);
  const ui =
    session.panelType === 'button'
      ? buildButtonPanelEditorUI(session.items, av)
      : buildSelectMenuPanelEditorUI(session.items, av);

  const channel = interaction.channel;
  const message = await channel?.messages?.fetch(messageId).catch(() => null);
  if (message?.editable) {
    await message.edit({ components: [ui], flags: MessageFlags.IsComponentsV2 });
  }

  await interaction.reply(
    buildSimpleReply(`${icons.tick} Added **${label}** to the panel.`, true),
  );

  return true;
}
