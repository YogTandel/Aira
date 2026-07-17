import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  MessageFlags,
  ModalBuilder,
  TextDisplayBuilder,
  TextInputBuilder,
  TextInputStyle,
  type ButtonInteraction,
  type ChannelSelectMenuInteraction,
  type ModalSubmitInteraction,
} from 'discord.js';

import { getGreetingSettings, setGreetingSettings } from '@/greeting/db/greetingDb';
import { buildGreetingPayload } from '@/greeting/dispatch';
import {
  clearPendingGreetingSetup,
  setPendingGreetingSetup,
  takePendingGreetingSetup,
} from '@/greeting/session';
import type { GreetingKind, GreetingMessageType } from '@/greeting/types';
import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';

function parseKindPrefix(customId: string): { kind: GreetingKind; prefix: string } | null {
  if (customId.startsWith('greet_')) return { kind: 'welcome', prefix: 'greet' };
  if (customId.startsWith('farewell_')) return { kind: 'farewell', prefix: 'farewell' };
  return null;
}

function assertOwner(
  interaction: ButtonInteraction | ChannelSelectMenuInteraction,
  userId: string,
) {
  if (interaction.user.id !== userId) {
    void interaction.reply(
      buildSimpleReply(`${icons.cross} Only the command user can use this menu.`, true),
    );
    return false;
  }
  return true;
}

function textInputRow(
  id: string,
  label: string,
  placeholder: string,
  required: boolean,
  style: TextInputStyle = TextInputStyle.Paragraph,
) {
  return new ActionRowBuilder<TextInputBuilder>().addComponents(
    new TextInputBuilder()
      .setCustomId(id)
      .setLabel(label)
      .setPlaceholder(placeholder)
      .setStyle(style)
      .setRequired(required)
      .setMaxLength(1000),
  );
}

function setupTypeModal(kind: GreetingKind, type: GreetingMessageType, userId: string) {
  const prefix = kind === 'welcome' ? 'greet' : 'farewell';
  const modal = new ModalBuilder()
    .setCustomId(`${prefix}_modal_${type}_${userId}`)
    .setTitle(kind === 'welcome' ? 'Welcome message' : 'Farewell message');

  if (type === 'simple') {
    return modal.addComponents(
      textInputRow('message', 'Message', 'Welcome {user} to {server}!', true),
    );
  }

  if (type === 'container') {
    return modal.addComponents(
      textInputRow('title', 'Title', 'Welcome!', false, TextInputStyle.Short),
      textInputRow('description', 'Description', 'Glad to have you in {server}.', true),
    );
  }

  return modal.addComponents(
    textInputRow('title', 'Title', 'Welcome!', false, TextInputStyle.Short),
    textInputRow('description', 'Description', 'Glad to have you in {server}.', true),
    textInputRow('color', 'Color (hex)', '#9b59b6', false, TextInputStyle.Short),
  );
}

async function saveFromSetup(
  interaction: ModalSubmitInteraction,
  kind: GreetingKind,
  type: GreetingMessageType,
  channelId: string,
) {
  const message =
    type === 'simple' ? interaction.fields.getTextInputValue('message') : null;
  const title =
    type !== 'simple' ? interaction.fields.getTextInputValue('title') || null : null;
  const description =
    type !== 'simple'
      ? interaction.fields.getTextInputValue('description') || null
      : null;
  const color =
    type === 'embed' ? interaction.fields.getTextInputValue('color') || null : null;

  const patch =
    kind === 'welcome'
      ? {
          welcome: {
            enabled: true,
            channelId,
            type,
            content: message,
            title,
            description,
            color,
            autoDelete: 0,
            thumbnail: null,
            image: null,
            footer: null,
          },
        }
      : {
          farewell: {
            enabled: true,
            channelId,
            type,
            content: message,
            title,
            description,
            color,
            autoDelete: 0,
            thumbnail: null,
            image: null,
            footer: null,
          },
        };

  await setGreetingSettings(interaction.guildId!, patch);

  const label = kind === 'welcome' ? 'Welcome' : 'Farewell';
  await interaction.reply(
    buildSimpleReply(`${icons.tick} ${label} configured in <#${channelId}> (${type}).`, true),
  );
}

export async function handleGreetingButton(interaction: ButtonInteraction) {
  const id = interaction.customId;
  const parsed = parseKindPrefix(id);
  if (!parsed) return false;

  const { kind, prefix } = parsed;

  if (id.startsWith(`${prefix}_setup_cancel_`)) {
    const userId = id.split('_').pop()!;
    if (!assertOwner(interaction, userId)) return true;
    clearPendingGreetingSetup(interaction.guildId!, userId);
    await interaction.update({ components: [] });
    return true;
  }

  const setupMatch = id.match(new RegExp(`^${prefix}_setup_(simple|container|embed)_(\\d+)$`));
  if (setupMatch) {
    const type = setupMatch[1] as GreetingMessageType;
    const userId = setupMatch[2]!;
    if (!assertOwner(interaction, userId)) return true;

    const row = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
      new ChannelSelectMenuBuilder()
        .setCustomId(`${prefix}_channel_${type}_${userId}`)
        .setPlaceholder('Select channel')
        .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    );

    const label = kind === 'welcome' ? 'Welcome' : 'Farewell';
    const container = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`### ${label} setup — ${type}`),
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent('Select the channel for messages:'),
      )
      .addActionRowComponents(row);

    await interaction.update({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  return false;
}

export async function handleGreetingChannelSelect(interaction: ChannelSelectMenuInteraction) {
  const id = interaction.customId;
  const parsed = parseKindPrefix(id);
  if (!parsed) return false;

  const { kind, prefix } = parsed;
  const match = id.match(new RegExp(`^${prefix}_channel_(simple|container|embed)_(\\d+)$`));
  if (!match) return false;

  const type = match[1] as GreetingMessageType;
  const userId = match[2]!;
  if (!assertOwner(interaction, userId)) return true;

  const channelId = interaction.values[0]!;
  setPendingGreetingSetup(interaction.guildId!, userId, { kind, type, channelId });

  await interaction.showModal(setupTypeModal(kind, type, userId));
  return true;
}

export async function handleGreetingModal(interaction: ModalSubmitInteraction) {
  const id = interaction.customId;
  const parsed = parseKindPrefix(id);
  if (!parsed) return false;

  const { kind, prefix } = parsed;
  const match = id.match(new RegExp(`^${prefix}_modal_(simple|container|embed)_(\\d+)$`));
  if (!match) return false;

  const type = match[1] as GreetingMessageType;
  const userId = match[2]!;
  if (interaction.user.id !== userId) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Only the command user can submit this.`, true),
    );
    return true;
  }

  const pending = takePendingGreetingSetup(interaction.guildId!, userId);
  if (!pending || pending.type !== type || pending.kind !== kind) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Setup session expired. Run setup again.`, true),
    );
    return true;
  }

  await saveFromSetup(interaction, kind, type, pending.channelId);
  return true;
}

export async function handleGreetingTestPreview(interaction: any, kind: GreetingKind) {
  const settings = await getGreetingSettings(interaction.guild.id);
  const config = kind === 'welcome' ? settings.welcome : settings.farewell;
  const payload = buildGreetingPayload(interaction.member, config);

  if (!payload) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Nothing to preview — finish setup first.`, true),
    );
  }

  return interaction.reply({
    ...payload,
    flags: Number(payload.flags ?? 0) | MessageFlags.Ephemeral,
  });
}
