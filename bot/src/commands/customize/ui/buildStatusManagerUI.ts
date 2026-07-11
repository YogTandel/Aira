import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import {
  ROTATE_TYPE_LABELS,
  countApproxUsers,
  ensureStatusEntries,
  formatEntryPreview,
  getPresenceSettings,
  parseStatusEntry,
  resolveStatusTemplate,
  type RotateActivityType,
} from '@/commands/customize/utils/presenceSettings';
import { icons } from '@/utils/icons';

export const STATUS_IDS = {
  add: 'customize_status_add',
  remove: 'customize_status_remove',
  next: 'customize_status_next',
  toggle: 'customize_status_toggle',
  interval: 'customize_status_interval',
  apply: 'customize_status_apply',
  back: 'customize_status_back',
  removeSelect: 'customize_status_remove_select',
  typeSelect: 'customize_status_type_select',
  addModal: 'customize_status_add_modal',
  intervalModal: 'customize_status_interval_modal',
  addInput: 'status_text_input',
  addStateInput: 'status_state_input',
  intervalInput: 'status_interval_input',
} as const;

export const ADD_TYPE_PREFIX = 'customize_status_add_type:';

function escapeMd(text: string) {
  return text.replace(/([*_`~|\\])/g, '\\$1');
}

export async function buildStatusManagerUI(client: any) {
  const settings = await getPresenceSettings();
  const entries = await ensureStatusEntries();
  const index = Math.min(
    Math.max(0, settings?.statusIndex ?? 0),
    Math.max(0, entries.length - 1),
  );
  const rotateOn = settings?.statusRotateEnabled ?? true;
  const rotateMs = settings?.statusRotateMs ?? 20_000;
  const servers = client.guilds?.cache?.size ?? 0;
  const users = countApproxUsers(client);
  const current = entries[index] ?? null;
  const currentPreview = current ? formatEntryPreview(current, client) : null;

  const listLines =
    entries.length === 0
      ? [`> ${icons.nothing} No statuses yet — tap **Add** to create one.`]
      : entries.map((entry, i) => {
          const marker = i === index ? '▶' : `${i + 1}.`;
          const preview = formatEntryPreview(entry, client);
          return `> ${marker} **${ROTATE_TYPE_LABELS[entry.type]}** \`${escapeMd(entry.text)}\`${
            entry.state ? `\n> ${icons.arrow} _${escapeMd(resolveStatusTemplate(entry.state, client))}_` : ''
          }\n> ${icons.arrow} *${escapeMd(preview)}*`;
        });

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `## ${icons.bot} Status Rotator`,
              ``,
              `> Rotate **Playing / Watching / Listening / Custom** like a rich presence.`,
              `> Dynamic: \`{servers}\` \`{users}\` \`{prefix}\` \`{help}\``,
              `> Optional 2nd line (state): site URL under Playing, etc.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 1024 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**Live**`,
          `> **Now:** ${currentPreview ? `\`${escapeMd(currentPreview)}\`` : '*none*'}`,
          `> **Servers:** \`${servers}\` · **Users:** \`${users}\``,
          `> **Rotate:** ${rotateOn ? `${icons.tick} On` : `${icons.cross} Off`} · every \`${Math.round(rotateMs / 1000)}s\``,
          `> **Slot:** \`${entries.length ? index + 1 : 0}/${entries.length}\``,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent([`**Queue**`, ...listLines].join('\n')),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(STATUS_IDS.add)
          .setLabel('Add')
          .setStyle(ButtonStyle.Success)
          .setEmoji(icons.tick),
        new ButtonBuilder()
          .setCustomId(STATUS_IDS.remove)
          .setLabel('Remove')
          .setStyle(ButtonStyle.Danger)
          .setEmoji(icons.cross)
          .setDisabled(entries.length === 0),
        new ButtonBuilder()
          .setCustomId(STATUS_IDS.next)
          .setLabel('Next')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(entries.length < 2),
        new ButtonBuilder()
          .setCustomId(STATUS_IDS.toggle)
          .setLabel(rotateOn ? 'Pause' : 'Resume')
          .setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(STATUS_IDS.interval)
          .setLabel('Interval')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji(icons.time),
        new ButtonBuilder()
          .setCustomId(STATUS_IDS.apply)
          .setLabel('Apply now')
          .setStyle(ButtonStyle.Primary)
          .setEmoji(icons.save),
      ),
    );

  if (entries.length > 0) {
    container.addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(STATUS_IDS.removeSelect)
          .setPlaceholder('Or pick a status to remove…')
          .setMinValues(1)
          .setMaxValues(1)
          .addOptions(
            entries.slice(0, 25).map((entry, i) => ({
              label: `#${i + 1} ${ROTATE_TYPE_LABELS[entry.type]}`.slice(0, 100),
              description: resolveStatusTemplate(entry.text, client).slice(0, 100) || undefined,
              value: String(i),
            })),
          ),
      ),
    );
  }

  return container;
}

export function buildTypePickerUI() {
  const types: { value: RotateActivityType; label: string; description: string }[] = [
    { value: 'playing', label: 'Playing', description: 'Playing !help • …' },
    { value: 'watching', label: 'Watching', description: 'Watching yoursite.com' },
    { value: 'listening', label: 'Listening to', description: 'Listening to your !play requests' },
    { value: 'competing', label: 'Competing in', description: 'Competing in …' },
    { value: 'custom', label: 'Custom status', description: 'Grey text under the bot name' },
  ];

  return new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `## ${icons.bot} Pick activity type`,
          ``,
          `> Choose how this slot should appear, then enter the text.`,
        ].join('\n'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(STATUS_IDS.typeSelect)
          .setPlaceholder('Activity type…')
          .addOptions(
            types.map((t) => ({
              label: t.label,
              description: t.description,
              value: t.value,
            })),
          ),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(STATUS_IDS.back)
          .setLabel('Back')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji(icons.cross),
      ),
    );
}

export function statusManagerReplyFlags(ephemeral = true) {
  return ephemeral
    ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
    : MessageFlags.IsComponentsV2;
}

export function buildStatusDeniedUI(client: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `## ${icons.cross} Developer Only`,
            ``,
            `> Only bot developers can manage the status rotator.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 1024 })),
      ),
  );
}

/** @deprecated kept for callers that still import parse via UI */
export { parseStatusEntry };
