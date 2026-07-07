import { AttachmentBuilder, EmbedBuilder } from 'discord.js';

import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { buildFleetSharedPanelComponents } from '@/music/fleet/buildFleetControls';

export type FleetCardAttachment = {
  workerId: WorkerId;
  name: string;
  buffer: Buffer;
};

function toAttachments(cards: FleetCardAttachment[]) {
  return cards.map(
    (card) => new AttachmentBuilder(card.buffer, { name: card.name }),
  );
}

/** Image-only embeds (no accent bar) stacked vertically + shared controls. */
export function buildFleetPanelPayload(options: { cards: FleetCardAttachment[] }) {
  const { cards } = options;

  const embeds = cards.map((card) =>
    new EmbedBuilder().setImage(`attachment://${card.name}`),
  );

  return {
    content: null,
    embeds,
    files: toAttachments(cards),
    components: buildFleetSharedPanelComponents(),
    allowedMentions: { parse: [] as const },
  };
}

export function buildFleetPanelControlsOnlyPayload(_options?: {
  slots?: FleetSlot[];
}) {
  return {
    components: buildFleetSharedPanelComponents(),
  };
}
