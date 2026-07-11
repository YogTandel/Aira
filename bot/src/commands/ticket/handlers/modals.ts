import {
  LabelBuilder,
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
  buildChannelConfigUI,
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
import { getPanelByName } from '@/ticket/db/ticketDb';

function slugCategory(name: string) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'ticket';
}

function labelInput(opts: {
  label: string;
  description?: string;
  customId: string;
  style: TextInputStyle;
  required?: boolean;
  maxLength?: number;
  minLength?: number;
  placeholder?: string;
  value?: string;
}) {
  const input = new TextInputBuilder()
    .setCustomId(opts.customId)
    .setStyle(opts.style)
    .setRequired(opts.required ?? false);

  if (opts.maxLength !== undefined) input.setMaxLength(opts.maxLength);
  if (opts.minLength !== undefined) input.setMinLength(opts.minLength);
  if (opts.placeholder) input.setPlaceholder(opts.placeholder);
  if (opts.value) input.setValue(opts.value);

  const label = new LabelBuilder()
    .setLabel(opts.label)
    .setTextInputComponent(input);

  if (opts.description) label.setDescription(opts.description);
  return label;
}

function buildOptionModal(messageId: string) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_add:option:${messageId}`)
    .setTitle('Configure Option')
    .addLabelComponents(
      labelInput({
        label: 'Option Name',
        customId: 'option_name',
        style: TextInputStyle.Short,
        required: true,
        maxLength: 100,
        placeholder: 'e.g. General Support',
      }),
      labelInput({
        label: 'Emoji (optional)',
        customId: 'emoji',
        style: TextInputStyle.Short,
        required: false,
        maxLength: 64,
        placeholder: 'e.g. 🎫 or Emoji Id or Markdown',
      }),
      labelInput({
        label: 'Description',
        customId: 'description',
        style: TextInputStyle.Short,
        required: true,
        maxLength: 100,
        placeholder: 'Brief description of this option',
      }),
      labelInput({
        label: 'Custom Message (optional)',
        customId: 'custom_message',
        style: TextInputStyle.Paragraph,
        required: false,
        maxLength: 500,
        placeholder: 'Custom message when this option is selected',
      }),
      labelInput({
        label: 'Image URL (optional)',
        customId: 'image_url',
        style: TextInputStyle.Short,
        required: false,
        maxLength: 512,
        placeholder: 'https://example.com/image.png',
      }),
    );
}

function buildButtonModal(messageId: string) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_add:button:${messageId}`)
    .setTitle('Configure Button')
    .addLabelComponents(
      labelInput({
        label: 'Button Name',
        customId: 'button_name',
        style: TextInputStyle.Short,
        required: true,
        maxLength: 80,
        placeholder: 'e.g. General Support',
      }),
      labelInput({
        label: 'Emoji (optional)',
        customId: 'emoji',
        style: TextInputStyle.Short,
        required: false,
        maxLength: 64,
        placeholder: 'e.g. 🎫 or Emoji Id or Markdown',
      }),
      labelInput({
        label: 'Custom Message (optional)',
        customId: 'custom_message',
        style: TextInputStyle.Paragraph,
        required: false,
        maxLength: 500,
        placeholder: 'Custom message when this button is clicked',
      }),
    );
}

export function buildAddItemModal(messageId: string, kind: 'button' | 'option') {
  return kind === 'option' ? buildOptionModal(messageId) : buildButtonModal(messageId);
}

export function buildPanelNameModal(
  messageId: string,
  session: { panelName?: string },
) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_panel_name:${messageId}`)
    .setTitle('Panel Name')
    .addLabelComponents(
      labelInput({
        label: 'Panel name',
        description: 'Used for /ticket delete-panel and settings',
        customId: 'panel_name',
        style: TextInputStyle.Short,
        required: true,
        minLength: 1,
        maxLength: 40,
        placeholder: 'e.g. Support, Appeals, Staff',
        value: session.panelName || undefined,
      }),
    );
}

export function buildPanelMessageModal(
  messageId: string,
  session: { panelTitle?: string; panelDescription?: string; panelImageUrl?: string },
) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_panel_message:${messageId}`)
    .setTitle('Edit Panel Message')
    .addLabelComponents(
      labelInput({
        label: 'Panel title',
        customId: 'panel_title',
        style: TextInputStyle.Short,
        required: true,
        maxLength: 100,
        placeholder: DEFAULT_PANEL_TITLE,
        value: session.panelTitle ?? DEFAULT_PANEL_TITLE,
      }),
      labelInput({
        label: 'Panel description',
        customId: 'panel_description',
        style: TextInputStyle.Paragraph,
        required: true,
        maxLength: 500,
        placeholder: DEFAULT_PANEL_DESCRIPTION,
        value: session.panelDescription ?? DEFAULT_PANEL_DESCRIPTION,
      }),
      labelInput({
        label: 'Image URL (optional)',
        customId: 'panel_image_url',
        style: TextInputStyle.Short,
        required: false,
        maxLength: 512,
        placeholder: 'https://example.com/banner.png',
        value: session.panelImageUrl || undefined,
      }),
    );
}

export function buildSystemMessageModal(
  messageId: string,
  session: { systemMessage?: string },
) {
  return new ModalBuilder()
    .setCustomId(`ticket:modal_system_message:${messageId}`)
    .setTitle('Edit System Message')
    .addLabelComponents(
      labelInput({
        label: 'System message',
        description: 'Shown when a ticket opens. Use {user} for the opener.',
        customId: 'system_message',
        style: TextInputStyle.Paragraph,
        required: true,
        maxLength: 1000,
        placeholder: DEFAULT_SYSTEM_MESSAGE,
        value: session.systemMessage ?? DEFAULT_SYSTEM_MESSAGE,
      }),
    );
}

export async function handleTicketModal(interaction: any): Promise<boolean> {
  if (await handleNamingModal(interaction)) return true;

  const id = interaction.customId;

  if (id.startsWith('ticket:modal_panel_name:')) {
    const messageId = id.slice('ticket:modal_panel_name:'.length);
    if (!messageId || !interaction.guild) return true;

    const session = await getSetupSession(messageId);
    if (!session || session.userId !== interaction.user.id) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Setup session expired. Run \`/ticket setup\` again.`, true),
      );
      return true;
    }

    const panelName = interaction.fields.getTextInputValue('panel_name').trim();
    if (!panelName) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Panel name is required.`, true),
      );
      return true;
    }

    const taken = await getPanelByName(interaction.guild.id, panelName);
    if (taken) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} Panel name \`${panelName}\` is already used. Pick another.`,
          true,
        ),
      );
      return true;
    }

    session.panelName = panelName;
    await saveSetupSession(messageId, session);

    const av = getBotAvatar(interaction.client, undefined, interaction.guild);
    const channel = interaction.channel;
    const message = await channel?.messages?.fetch(messageId).catch(() => null);
    if (message?.editable) {
      await message.edit({
        components: [buildChannelConfigUI(session, av)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await interaction.reply(
      buildSimpleReply(`${icons.tick} Panel name set to \`${panelName}\`.`, true),
    );
    return true;
  }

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
