import {
  LabelBuilder,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { isBotDeveloper } from '@/commands/customize/utils/isBotDeveloper';
import {
  ACTIVITY_TYPE_LABELS,
  MAX_STATUS_MESSAGES,
  MAX_STATUS_ROTATE_MS,
  MIN_STATUS_ROTATE_MS,
  applyStoredPresence,
  encodeActivityEntry,
  ensureActivityMessages,
  getPresenceSettings,
  isStoredActivityType,
  savePresenceSettings,
  type StoredActivityType,
} from '@/commands/customize/utils/presenceSettings';
import { restartStatusRotator } from '@/commands/customize/utils/statusRotator';
import {
  ACTIVITY_IDS,
  activityManagerReplyFlags,
  buildActivityDeniedUI,
  buildActivityManagerUI,
  buildActivityTypePickerUI,
} from '@/commands/customize/ui/buildActivityManagerUI';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

function deny(interaction: any) {
  return interaction.reply({
    components: [buildActivityDeniedUI(interaction.client)],
    flags: activityManagerReplyFlags(true),
  });
}

async function refreshCard(interaction: any) {
  const ui = await buildActivityManagerUI(interaction.client);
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

function addModalCustomId(type: StoredActivityType) {
  return `${ACTIVITY_IDS.addModal}:${type}`;
}

function parseAddModalType(customId: string): StoredActivityType | null {
  if (!customId.startsWith(`${ACTIVITY_IDS.addModal}:`)) return null;
  const type = customId.slice(`${ACTIVITY_IDS.addModal}:`.length);
  return isStoredActivityType(type) ? type : null;
}

function buildAddModal(type: StoredActivityType) {
  return new ModalBuilder()
    .setCustomId(addModalCustomId(type))
    .setTitle(`Add · ${ACTIVITY_TYPE_LABELS[type]}`.slice(0, 45))
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Activity text')
        .setDescription('Supports {servers}, {users}, {prefix}, {help}')
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId(ACTIVITY_IDS.addInput)
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(128)
            .setPlaceholder(
              type === 'watching'
                ? 'e.g. Aira'
                : type === 'listening'
                  ? 'e.g. your {prefix}play requests'
                  : type === 'playing'
                    ? 'e.g. {help} • music'
                    : 'e.g. best bot',
            ),
        ),
      new LabelBuilder()
        .setLabel('Second line (optional)')
        .setDescription('Shown under the activity (e.g. website)')
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId(ACTIVITY_IDS.addStateInput)
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
            .setMaxLength(128)
            .setPlaceholder('e.g. airahq.vercel.app'),
        ),
    );
}

export async function handleCustomizeActivityButton(interaction: any): Promise<boolean> {
  const id = interaction.customId as string;
  if (!id?.startsWith('customize_activity_')) return false;
  if (
    id === ACTIVITY_IDS.removeSelect ||
    id === ACTIVITY_IDS.typeSelect ||
    id.startsWith(`${ACTIVITY_IDS.addModal}:`) ||
    id === ACTIVITY_IDS.intervalModal
  ) {
    return false;
  }

  if (!isBotDeveloper(interaction.user.id)) {
    await deny(interaction);
    return true;
  }

  if (id === ACTIVITY_IDS.add) {
    await interaction.update({
      components: [buildActivityTypePickerUI()],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  if (id === ACTIVITY_IDS.back) {
    await interaction.deferUpdate();
    await refreshCard(interaction);
    return true;
  }

  if (id === ACTIVITY_IDS.interval) {
    const modal = new ModalBuilder()
      .setCustomId(ACTIVITY_IDS.intervalModal)
      .setTitle('Activity rotate interval')
      .addLabelComponents(
        new LabelBuilder()
          .setLabel('Interval (seconds)')
          .setDescription(`${MIN_STATUS_ROTATE_MS / 1000}–${MAX_STATUS_ROTATE_MS / 1000} seconds`)
          .setTextInputComponent(
            new TextInputBuilder()
              .setCustomId(ACTIVITY_IDS.intervalInput)
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(4)
              .setPlaceholder('20'),
          ),
      );
    await interaction.showModal(modal);
    return true;
  }

  if (id === ACTIVITY_IDS.remove) {
    const messages = await ensureActivityMessages();
    if (!messages.length) {
      await interaction.reply(buildSimpleReply(`${icons.cross} No activities to remove.`, true));
      return true;
    }

    await interaction.deferUpdate();
    const settings = await getPresenceSettings();
    const idx = Math.min(Math.max(0, settings?.activityIndex ?? 0), messages.length - 1);
    const next = messages.filter((_, i) => i !== idx);
    await savePresenceSettings({
      activityMessages: next.length ? next : null,
      activityType: null,
      activityText: null,
      activityIndex: 0,
    });
    await applyStoredPresence(interaction.client, { mode: 'activity' });
    await restartStatusRotator(interaction.client);
    await refreshCard(interaction);
    return true;
  }

  if (id === ACTIVITY_IDS.next) {
    await interaction.deferUpdate();
    await applyStoredPresence(interaction.client, { advance: true, mode: 'activity' });
    await refreshCard(interaction);
    return true;
  }

  if (id === ACTIVITY_IDS.toggle) {
    await interaction.deferUpdate();
    const settings = await getPresenceSettings();
    const next = !(settings?.activityRotateEnabled ?? true);
    await savePresenceSettings({ activityRotateEnabled: next });
    await restartStatusRotator(interaction.client);
    await applyStoredPresence(interaction.client, { mode: 'activity' });
    await refreshCard(interaction);
    return true;
  }

  if (id === ACTIVITY_IDS.apply) {
    await interaction.deferUpdate();
    await applyStoredPresence(interaction.client, { mode: 'activity' });
    await restartStatusRotator(interaction.client);
    await refreshCard(interaction);
    return true;
  }

  return false;
}

export async function handleCustomizeActivitySelect(interaction: any): Promise<boolean> {
  const id = interaction.customId as string;

  if (id === ACTIVITY_IDS.typeSelect) {
    if (!isBotDeveloper(interaction.user.id)) {
      await deny(interaction);
      return true;
    }

    const type = interaction.values[0] as string;
    if (!isStoredActivityType(type)) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Invalid type.`, true));
      return true;
    }

    await interaction.showModal(buildAddModal(type));
    return true;
  }

  if (id !== ACTIVITY_IDS.removeSelect) return false;

  if (!isBotDeveloper(interaction.user.id)) {
    await deny(interaction);
    return true;
  }

  const idx = Number(interaction.values[0]);
  const messages = await ensureActivityMessages();
  if (!Number.isInteger(idx) || idx < 0 || idx >= messages.length) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Invalid selection.`, true));
    return true;
  }

  await interaction.deferUpdate();
  const next = messages.filter((_, i) => i !== idx);
  await savePresenceSettings({
    activityMessages: next.length ? next : null,
    activityType: null,
    activityText: null,
    activityIndex: 0,
  });
  await applyStoredPresence(interaction.client, { mode: 'activity' });
  await restartStatusRotator(interaction.client);
  await refreshCard(interaction);
  return true;
}

export async function handleCustomizeActivityModal(interaction: any): Promise<boolean> {
  const id = interaction.customId as string;
  const addType = parseAddModalType(id);

  if (!addType && id !== ACTIVITY_IDS.intervalModal) return false;

  if (!isBotDeveloper(interaction.user.id)) {
    await deny(interaction);
    return true;
  }

  if (addType) {
    const text = interaction.fields.getTextInputValue(ACTIVITY_IDS.addInput)?.trim().slice(0, 128);
    const state =
      interaction.fields.getTextInputValue(ACTIVITY_IDS.addStateInput)?.trim().slice(0, 128) ||
      null;

    if (!text) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Activity text cannot be empty.`, true));
      return true;
    }

    const messages = await ensureActivityMessages();
    if (messages.length >= MAX_STATUS_MESSAGES) {
      await interaction.reply(
        buildSimpleReply(
          `${icons.cross} Max **${MAX_STATUS_MESSAGES}** activities. Remove one first.`,
          true,
        ),
      );
      return true;
    }

    const encoded = encodeActivityEntry(addType, text, state);
    if (messages.some((m) => m.toLowerCase() === encoded.toLowerCase())) {
      await interaction.reply(
        buildSimpleReply(`${icons.warn} That activity is already in the queue.`, true),
      );
      return true;
    }

    const next = [...messages, encoded];
    await savePresenceSettings({
      activityMessages: next,
      activityType: addType,
      activityText: text,
      activityIndex: next.length - 1,
      presenceMode: 'activity',
    });
    await applyStoredPresence(interaction.client, { mode: 'activity' });
    await restartStatusRotator(interaction.client);

    const ui = await buildActivityManagerUI(interaction.client);
    await interaction.deferUpdate();
    await interaction.editReply({
      components: [ui],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  const raw = interaction.fields.getTextInputValue(ACTIVITY_IDS.intervalInput)?.trim();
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
  await savePresenceSettings({ activityRotateMs: ms });
  await restartStatusRotator(interaction.client);

  const ui = await buildActivityManagerUI(interaction.client);
  await interaction.deferUpdate();
  await interaction.editReply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });
  return true;
}
