import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { CURFEW_ACCENT, CUSTOM_IDS, formatHM } from './constants';
import { getCurfewSettings, type CurfewSettings } from './settings';

export async function buildCurfewSetupUI(
  client: any,
  user: any,
  guild: any,
  disabled = false,
  settings?: CurfewSettings,
) {
  const cfg = settings ?? (await getCurfewSettings(guild.id));
  const icon =
    guild?.iconURL?.({ size: 1024 }) ||
    user?.displayAvatarURL?.({ size: 512 }) ||
    client?.user?.displayAvatarURL?.();

  const statusLabel = cfg.enabled ? `${icons.tick} Enabled` : `${icons.cross} Disabled`;
  const window = `${formatHM(cfg.startHour, cfg.startMinute)} → ${formatHM(cfg.endHour, cfg.endMinute)} UTC`;
  const stateLabel = cfg.lastState === 'started' ? 'Currently in curfew' : 'Currently normal';

  const container = new ContainerBuilder()
    .setAccentColor(CURFEW_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.antinuke} **Curfew**`),
          new TextDisplayBuilder().setContent(
            `> Automatically remove **Administrator** from every role during a scheduled window, then restore it afterward.`,
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `- **Status:** ${statusLabel} (${stateLabel})`,
          `- **Window:** ${window}`,
          `- **Notify owner:** ${cfg.notifyOwner ? `${icons.tick} On` : `${icons.cross} Off`}`,
          `- **Derank bots:** ${cfg.derankBots ? `${icons.tick} On` : `${icons.cross} Off`}`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `> Times are in **UTC**. The bot's own role is always kept safe so it can restore permissions afterward.`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(CUSTOM_IDS.toggleEnabled)
          .setLabel(cfg.enabled ? 'Disable Curfew' : 'Enable Curfew')
          .setStyle(cfg.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
          .setDisabled(disabled),
        new ButtonBuilder()
          .setCustomId(CUSTOM_IDS.setTime)
          .setLabel(`Set time (${window})`)
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabled),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(CUSTOM_IDS.toggleNotify)
          .setLabel(cfg.notifyOwner ? 'Notify owner: On' : 'Notify owner: Off')
          .setStyle(cfg.notifyOwner ? ButtonStyle.Primary : ButtonStyle.Secondary)
          .setDisabled(disabled),
        new ButtonBuilder()
          .setCustomId(CUSTOM_IDS.toggleDerank)
          .setLabel(cfg.derankBots ? 'Derank bots: On' : 'Derank bots: Off')
          .setStyle(cfg.derankBots ? ButtonStyle.Primary : ButtonStyle.Secondary)
          .setDisabled(disabled),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    allowedMentions: { parse: [] as const },
  };
}
