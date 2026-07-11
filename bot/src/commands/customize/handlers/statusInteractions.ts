import {
  LabelBuilder,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { isBotDeveloper } from '@/commands/customize/utils/isBotDeveloper';
import {
  MAX_STATUS_MESSAGES,
  MAX_STATUS_ROTATE_MS,
  MIN_STATUS_ROTATE_MS,
  applyStoredPresence,
  ensureStatusMessages,
  getPresenceSettings,
  savePresenceSettings,
} from '@/commands/customize/utils/presenceSettings';
import { restartStatusRotator } from '@/commands/customize/utils/statusRotator';
import {
  STATUS_IDS,
  buildStatusDeniedUI,
  buildStatusManagerUI,
  statusManagerReplyFlags,
} from '@/commands/customize/ui/buildStatusManagerUI';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

function deny(interaction: any) {
  return interaction.reply({
    components: [buildStatusDeniedUI(interaction.client)],
    flags: statusManagerReplyFlags(true),
  });
}

async function refreshCard(interaction: any) {
  const ui = await buildStatusManagerUI(interaction.client);
  if (interaction.deferred || interaction.replied) {
    await interaction.editReply({
      components: [ui],
      flags: MessageFlags.IsComponentsV2,
    });
    return;
  }
  await interaction.update({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function handleCustomizeStatusButton(interaction: any): Promise<boolean> {
  const id = interaction.customId as string;
  if (!id?.startsWith('customize_status_')) return false;
  if (id === STATUS_IDS.removeSelect) return false;
  if (id === STATUS_IDS.addModal || id === STATUS_IDS.intervalModal) return false;

  if (!isBotDeveloper(interaction.user.id)) {
    await deny(interaction);
    return true;
  }

  if (id === STATUS_IDS.add) {
    const modal = new ModalBuilder()
      .setCustomId(STATUS_IDS.addModal)
      .setTitle('Add status')
      .addLabelComponents(
        new LabelBuilder()
          .setLabel('Status text')
          .setDescription('Supports {servers}, {users}, {prefix}, {help}')
          .setTextInputComponent(
            new TextInputBuilder()
              .setCustomId(STATUS_IDS.addInput)
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(128)
              .setPlaceholder('e.g. {servers} servers • {users} users'),
          ),
      );
    await interaction.showModal(modal);
    return true;
  }

  if (id === STATUS_IDS.interval) {
    const modal = new ModalBuilder()
      .setCustomId(STATUS_IDS.intervalModal)
      .setTitle('Rotate interval')
      .addLabelComponents(
        new LabelBuilder()
          .setLabel('Interval (seconds)')
          .setDescription(`${MIN_STATUS_ROTATE_MS / 1000}–${MAX_STATUS_ROTATE_MS / 1000} seconds`)
          .setTextInputComponent(
            new TextInputBuilder()
              .setCustomId(STATUS_IDS.intervalInput)
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(4)
              .setPlaceholder('20'),
          ),
      );
    await interaction.showModal(modal);
    return true;
  }

  if (id === STATUS_IDS.remove) {
    const messages = await ensureStatusMessages();
    if (!messages.length) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} No statuses to remove.`, true),
      );
      return true;
    }

    await interaction.deferUpdate();
    const settings = await getPresenceSettings();
    const idx = Math.min(
      Math.max(0, settings?.statusIndex ?? 0),
      messages.length - 1,
    );
    const next = messages.filter((_, i) => i !== idx);
    await savePresenceSettings({
      statusMessages: next.length ? next : null,
      customStatus: next[0] ?? null,
      statusIndex: 0,
      activityType: null,
      activityText: null,
    });
    await applyStoredPresence(interaction.client);
    await restartStatusRotator(interaction.client);
    await refreshCard(interaction);
    return true;
  }

  if (id === STATUS_IDS.next) {
    await interaction.deferUpdate();
    await applyStoredPresence(interaction.client, { advance: true });
    await refreshCard(interaction);
    return true;
  }

  if (id === STATUS_IDS.toggle) {
    await interaction.deferUpdate();
    const messages = await ensureStatusMessages();
    const settings = await getPresenceSettings();
    const next = !(settings?.statusRotateEnabled ?? true);
    await savePresenceSettings({ statusRotateEnabled: next });
    await restartStatusRotator(interaction.client);
    if (!next && messages.length) {
      await applyStoredPresence(interaction.client);
    }
    await refreshCard(interaction);
    return true;
  }

  if (id === STATUS_IDS.apply) {
    await interaction.deferUpdate();
    await applyStoredPresence(interaction.client);
    await refreshCard(interaction);
    return true;
  }

  return false;
}

export async function handleCustomizeStatusSelect(interaction: any): Promise<boolean> {
  if (interaction.customId !== STATUS_IDS.removeSelect) return false;

  if (!isBotDeveloper(interaction.user.id)) {
    await deny(interaction);
    return true;
  }

  const idx = Number(interaction.values[0]);
  const messages = await ensureStatusMessages();
  if (!Number.isInteger(idx) || idx < 0 || idx >= messages.length) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Invalid selection.`, true));
    return true;
  }

  await interaction.deferUpdate();
  const next = messages.filter((_, i) => i !== idx);
  await savePresenceSettings({
    statusMessages: next.length ? next : null,
    customStatus: next[0] ?? null,
    statusIndex: 0,
    activityType: null,
    activityText: null,
  });
  await applyStoredPresence(interaction.client);
  await restartStatusRotator(interaction.client);
  await refreshCard(interaction);
  return true;
}

export async function handleCustomizeStatusModal(interaction: any): Promise<boolean> {
  const id = interaction.customId as string;
  if (id !== STATUS_IDS.addModal && id !== STATUS_IDS.intervalModal) return false;

  if (!isBotDeveloper(interaction.user.id)) {
    await deny(interaction);
    return true;
  }

  if (id === STATUS_IDS.addModal) {
    const text = interaction.fields.getTextInputValue(STATUS_IDS.addInput)?.trim().slice(0, 128);
    if (!text) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Status cannot be empty.`, true));
      return true;
    }

    const messages = await ensureStatusMessages();
    if (messages.length >= MAX_STATUS_MESSAGES) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} Max **${MAX_STATUS_MESSAGES}** statuses. Remove one first.`,
          true,
        ),
      );
      return true;
    }

    if (messages.some((m) => m.toLowerCase() === text.toLowerCase())) {
      await interaction.reply(
        buildSimpleReply(`${icons.warn} That status is already in the queue.`, true),
      );
      return true;
    }

    const next = [...messages, text];
    await savePresenceSettings({
      statusMessages: next,
      customStatus: text,
      activityType: null,
      activityText: null,
      statusIndex: next.length - 1,
    });
    await applyStoredPresence(interaction.client);
    await restartStatusRotator(interaction.client);

    const ui = await buildStatusManagerUI(interaction.client);
    await interaction.deferUpdate();
    await interaction.editReply({
      components: [ui],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  // interval modal
  const raw = interaction.fields.getTextInputValue(STATUS_IDS.intervalInput)?.trim();
  const seconds = Number(raw);
  if (!Number.isFinite(seconds) || seconds < MIN_STATUS_ROTATE_MS / 1000) {
    await interaction.reply(
      buildSimpleReply(
        `${icons.cross} Interval must be at least **${MIN_STATUS_ROTATE_MS / 1000}s**.`,
        true,
      ),
    );
    return true;
  }

  const ms = Math.min(MAX_STATUS_ROTATE_MS, Math.round(seconds * 1000));
  await savePresenceSettings({ statusRotateMs: ms });
  await restartStatusRotator(interaction.client);

  const ui = await buildStatusManagerUI(interaction.client);
  await interaction.deferUpdate();
  await interaction.editReply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });
  return true;
}
