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
  ACTIVITY_TYPE_LABELS,
  countApproxUsers,
  ensureActivityEntries,
  formatActivityPreview,
  getPresenceSettings,
  resolveStatusTemplate,
  type StoredActivityType,
} from '@/commands/customize/utils/presenceSettings';
import { icons } from '@/utils/icons';

export const ACTIVITY_IDS = {
  add: 'customize_activity_add',
  remove: 'customize_activity_remove',
  next: 'customize_activity_next',
  toggle: 'customize_activity_toggle',
  interval: 'customize_activity_interval',
  apply: 'customize_activity_apply',
  back: 'customize_activity_back',
  removeSelect: 'customize_activity_remove_select',
  typeSelect: 'customize_activity_type_select',
  addModal: 'customize_activity_add_modal',
  intervalModal: 'customize_activity_interval_modal',
  addInput: 'activity_text_input',
  addStateInput: 'activity_state_input',
  intervalInput: 'activity_interval_input',
} as const;

function escapeMd(text: string) {
  return text.replace(/([*_`~|\\])/g, '\\$1');
}

export async function buildActivityManagerUI(client: any) {
  const settings = await getPresenceSettings();
  const entries = await ensureActivityEntries();
  const index = Math.min(
    Math.max(0, settings?.activityIndex ?? 0),
    Math.max(0, entries.length - 1),
  );
  const rotateOn = settings?.activityRotateEnabled ?? true;
  const rotateMs = settings?.activityRotateMs ?? 20_000;
  const mode = settings?.presenceMode === 'activity' ? 'activity' : 'custom';
  const servers = client.guilds?.cache?.size ?? 0;
  const users = countApproxUsers(client);
  const current = entries[index] ?? null;
  const currentPreview = current ? formatActivityPreview(current, client) : null;

  const listLines =
    entries.length === 0
      ? [`> ${icons.nothing} No activities — tap **Add**.`]
      : entries.map((entry, i) => {
          const marker = i === index ? '▶' : `${i + 1}.`;
          return `> ${marker} **${ACTIVITY_TYPE_LABELS[entry.type]}** \`${escapeMd(entry.text)}\`${
            entry.state
              ? `\n> ${icons.arrow} _${escapeMd(resolveStatusTemplate(entry.state, client))}_`
              : ''
          }\n> ${icons.arrow} *${escapeMd(formatActivityPreview(entry, client))}*`;
        });

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `## ${icons.bot} Activity Rotator`,
              ``,
              `> **Playing / Watching / Listening / Competing** only.`,
              `> For grey custom text, use \`/customize status\`.`,
              `> Dynamic: \`{servers}\` \`{users}\` \`{prefix}\` \`{help}\``,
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
          `> **Mode:** ${mode === 'activity' ? `${icons.tick} Activity (this card)` : `${icons.warn} Custom — press **Use activity**`}`,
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
          .setCustomId(ACTIVITY_IDS.add)
          .setLabel('Add')
          .setStyle(ButtonStyle.Success)
          .setEmoji(icons.tick),
        new ButtonBuilder()
          .setCustomId(ACTIVITY_IDS.remove)
          .setLabel('Remove')
          .setStyle(ButtonStyle.Danger)
          .setEmoji(icons.cross)
          .setDisabled(entries.length === 0),
        new ButtonBuilder()
          .setCustomId(ACTIVITY_IDS.next)
          .setLabel('Next')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(entries.length < 2),
        new ButtonBuilder()
          .setCustomId(ACTIVITY_IDS.toggle)
          .setLabel(rotateOn ? 'Pause' : 'Resume')
          .setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(ACTIVITY_IDS.interval)
          .setLabel('Interval')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji(icons.time),
        new ButtonBuilder()
          .setCustomId(ACTIVITY_IDS.apply)
          .setLabel('Use activity')
          .setStyle(ButtonStyle.Primary)
          .setEmoji(icons.save),
      ),
    );

  if (entries.length > 0) {
    container.addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(ACTIVITY_IDS.removeSelect)
          .setPlaceholder('Or pick an activity to remove…')
          .setMinValues(1)
          .setMaxValues(1)
          .addOptions(
            entries.slice(0, 25).map((entry, i) => ({
              label: `#${i + 1} ${ACTIVITY_TYPE_LABELS[entry.type]}`.slice(0, 100),
              description: resolveStatusTemplate(entry.text, client).slice(0, 100) || undefined,
              value: String(i),
            })),
          ),
      ),
    );
  }

  return container;
}

export function buildActivityTypePickerUI() {
  const types: { value: StoredActivityType; label: string; description: string }[] = [
    { value: 'playing', label: 'Playing', description: 'Playing !help • …' },
    { value: 'watching', label: 'Watching', description: 'Watching Aira / your site' },
    { value: 'listening', label: 'Listening to', description: 'Listening to your !play requests' },
    { value: 'competing', label: 'Competing in', description: 'Competing in …' },
  ];

  return new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `## ${icons.bot} Pick activity type`,
          ``,
          `> Choose Playing / Watching / Listening / Competing.`,
        ].join('\n'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(ACTIVITY_IDS.typeSelect)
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
          .setCustomId(ACTIVITY_IDS.back)
          .setLabel('Back')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji(icons.cross),
      ),
    );
}

export function activityManagerReplyFlags(ephemeral = true) {
  return ephemeral
    ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
    : MessageFlags.IsComponentsV2;
}

export function buildActivityDeniedUI(client: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `## ${icons.cross} Developer Only`,
            ``,
            `> Only bot developers can manage the activity rotator.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 1024 })),
      ),
  );
}
