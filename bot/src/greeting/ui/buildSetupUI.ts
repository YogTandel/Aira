import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';

import type { GreetingKind } from '@/greeting/types';
import { icons } from '@/utils/icons';

export function buildGreetingSetupUI(kind: GreetingKind, userId: string) {
  const label = kind === 'welcome' ? 'Welcome' : 'Farewell';
  const prefix = kind === 'welcome' ? 'greet' : 'farewell';

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`${prefix}_setup_simple_${userId}`)
      .setLabel('Simple')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`${prefix}_setup_container_${userId}`)
      .setLabel('Container')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`${prefix}_setup_embed_${userId}`)
      .setLabel('Embed')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`${prefix}_setup_cancel_${userId}`)
      .setLabel('Cancel')
      .setStyle(ButtonStyle.Danger),
  );

  const container = new ContainerBuilder()
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${label} setup`))
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${icons.info} Choose a message style:`,
          '',
          '**Simple** — plain text with placeholders',
          '**Container** — Components V2 card (title, description, image)',
          '**Embed** — classic embed with color, footer, thumbnail',
        ].join('\n'),
      ),
    )
    .addActionRowComponents(row);

  return { components: [container], flags: MessageFlags.IsComponentsV2 };
}
