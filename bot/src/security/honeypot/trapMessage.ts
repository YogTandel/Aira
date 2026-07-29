import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import {
  CUSTOM_IDS,
  HONEYPOT_THUMBNAIL,
  actionText,
  countButtonLabel,
  type HoneypotAction,
} from './constants';

/** Trap-channel warning — matches the standalone honeypot bot UI. */
export function buildTrapMessagePayload(
  action: HoneypotAction = 'softban',
  moderatedCount = 0,
) {
  const container = new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `## DO NOT SEND MESSAGES IN THIS CHANNEL\n\nThis channel is used to catch spam bots. Any messages sent here will result in **${actionText(action)}**.`,
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(HONEYPOT_THUMBNAIL)),
  );

  container.addActionRowComponents(
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(CUSTOM_IDS.moderatedCount)
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🍯')
        .setLabel(countButtonLabel(action, moderatedCount)),
    ),
  );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}
