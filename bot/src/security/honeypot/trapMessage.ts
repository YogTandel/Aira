import { ContainerBuilder, MessageFlags, TextDisplayBuilder } from 'discord.js';

import { icons } from '@/utils/icons';
import { HONEYPOT_ACCENT, TRAP_WARNING_DESCRIPTION, TRAP_WARNING_TITLE } from './constants';

export function buildTrapMessagePayload() {
  const container = new ContainerBuilder()
    .setAccentColor(HONEYPOT_ACCENT)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${icons.warn} ${TRAP_WARNING_TITLE}`),
      new TextDisplayBuilder().setContent(`> ${TRAP_WARNING_DESCRIPTION}`),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}
