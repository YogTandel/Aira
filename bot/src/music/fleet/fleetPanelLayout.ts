import { AttachmentBuilder, EmbedBuilder } from 'discord.js';

import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { buildFleetSharedPanelComponents } from '@/music/fleet/buildFleetControls';
import type { MusicPlayerControlState } from '@/music/playerControls';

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

function buildPanelComponents(options: {
  controllable: boolean;
  controlState: MusicPlayerControlState;
}) {
  return buildFleetSharedPanelComponents(options);
}

/** Image-only embeds (no accent bar) stacked vertically + shared controls. */
export function buildFleetPanelPayload(options: {
  cards: FleetCardAttachment[];
  controllable: boolean;
  controlState: MusicPlayerControlState;
}) {
  const { cards, controllable, controlState } = options;

  const embeds = cards.map((card) =>
    new EmbedBuilder().setImage(`attachment://${card.name}`),
  );

  return {
    content: null,
    embeds,
    files: toAttachments(cards),
    // Replace prior card images on edit (omit = Discord keeps old attachments).
    attachments: [],
    components: buildPanelComponents({ controllable, controlState }),
    allowedMentions: { parse: [] as const },
  };
}

export function buildFleetPanelControlsOnlyPayload(options: {
  controllable: boolean;
  controlState: MusicPlayerControlState;
}) {
  return {
    components: buildPanelComponents(options),
  };
}
