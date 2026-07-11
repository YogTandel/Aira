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
  countApproxUsers,
  ensureStatusMessages,
  getPresenceSettings,
  resolveStatusTemplate,
} from '@/commands/customize/utils/presenceSettings';
import { icons } from '@/utils/icons';

export const STATUS_IDS = {
  add: 'customize_status_add',
  remove: 'customize_status_remove',
  next: 'customize_status_next',
  toggle: 'customize_status_toggle',
  interval: 'customize_status_interval',
  apply: 'customize_status_apply',
  removeSelect: 'customize_status_remove_select',
  addModal: 'customize_status_add_modal',
  intervalModal: 'customize_status_interval_modal',
  addInput: 'status_text_input',
  intervalInput: 'status_interval_input',
} as const;

function escapeMd(text: string) {
  return text.replace(/([*_`~|\\])/g, '\\$1');
}

export async function buildStatusManagerUI(client: any) {
  const settings = await getPresenceSettings();
  const messages = await ensureStatusMessages();
  const index = Math.min(
    Math.max(0, settings?.statusIndex ?? 0),
    Math.max(0, messages.length - 1),
  );
  const rotateOn = settings?.statusRotateEnabled ?? true;
  const rotateMs = settings?.statusRotateMs ?? 20_000;
  const mode = settings?.presenceMode === 'activity' ? 'activity' : 'custom';
  const servers = client.guilds?.cache?.size ?? 0;
  const users = countApproxUsers(client);
  const current = messages[index] ?? null;
  const currentResolved = current ? resolveStatusTemplate(current, client) : null;

  const listLines =
    messages.length === 0
      ? [`> ${icons.nothing} No custom statuses — tap **Add**.`]
      : messages.map((msg, i) => {
          const marker = i === index ? '▶' : `${i + 1}.`;
          const preview = resolveStatusTemplate(msg, client);
          return `> ${marker} \`${escapeMd(msg)}\`\n> ${icons.arrow} *${escapeMd(preview)}*`;
        });

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `## ${icons.bot} Custom Status Rotator`,
              ``,
              `> Grey text under the bot name only.`,
              `> For **Playing / Watching**, use \`/customize activitytype\`.`,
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
          `> **Mode:** ${mode === 'custom' ? `${icons.tick} Custom (this card)` : `${icons.warn} Activity — open \`/customize activitytype\``}`,
          `> **Now:** ${currentResolved ? `\`${escapeMd(currentResolved)}\`` : '*none*'}`,
          `> **Servers:** \`${servers}\` · **Users:** \`${users}\``,
          `> **Rotate:** ${rotateOn ? `${icons.tick} On` : `${icons.cross} Off`} · every \`${Math.round(rotateMs / 1000)}s\``,
          `> **Slot:** \`${messages.length ? index + 1 : 0}/${messages.length}\``,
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
          .setDisabled(messages.length === 0),
        new ButtonBuilder()
          .setCustomId(STATUS_IDS.next)
          .setLabel('Next')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(messages.length < 2),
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
          .setLabel('Use custom')
          .setStyle(ButtonStyle.Primary)
          .setEmoji(icons.save),
      ),
    )
    .addActionRowComponents(
      ...(messages.length
        ? [
            new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
              new StringSelectMenuBuilder()
                .setCustomId(STATUS_IDS.removeSelect)
                .setPlaceholder('Or pick a status to remove…')
                .setMinValues(1)
                .setMaxValues(1)
                .addOptions(
                  messages.slice(0, 25).map((msg, i) => ({
                    label: `#${i + 1} ${msg}`.slice(0, 100),
                    description: resolveStatusTemplate(msg, client).slice(0, 100) || undefined,
                    value: String(i),
                  })),
                ),
            ),
          ]
        : []),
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
