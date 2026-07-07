import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ContainerBuilder,
  EmbedBuilder,
  FileBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
} from 'discord.js';

import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { buildFleetPanelComponents } from '@/music/fleet/buildFleetControls';
import type { MusicPlayerControlState } from '@/music/playerControls';

export type FleetCardAttachment = {
  workerId: WorkerId;
  name: string;
  buffer: Buffer;
};

function buildControlRows(
  selectedWorkerId: WorkerId,
  presentWorkers: WorkerId[],
  slots: FleetSlot[],
  controlState: MusicPlayerControlState,
  controllable: boolean,
) {
  return buildFleetPanelComponents(
    selectedWorkerId,
    presentWorkers,
    slots,
    controlState,
    controllable,
  );
}

function toAttachments(cards: FleetCardAttachment[]) {
  return cards.map(
    (card) => new AttachmentBuilder(card.buffer, { name: card.name }),
  );
}

/** V2 container — one File component per card, stacked top to bottom. */
export function buildFleetPanelV2Payload(options: {
  cards: FleetCardAttachment[];
  selectedWorkerId: WorkerId;
  presentWorkers: WorkerId[];
  slots: FleetSlot[];
  controlState: MusicPlayerControlState;
  controllable: boolean;
}) {
  const { cards, selectedWorkerId, presentWorkers, slots, controlState, controllable } =
    options;

  const container = new ContainerBuilder();

  for (const card of cards) {
    container.addFileComponents(new FileBuilder().setURL(`attachment://${card.name}`));
  }

  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
  );

  const controlRows = buildControlRows(
    selectedWorkerId,
    presentWorkers,
    slots,
    controlState,
    controllable,
  );

  container.addActionRowComponents(
    ...(controlRows as ActionRowBuilder<ButtonBuilder>[]),
  );

  return {
    content: null,
    embeds: [] as EmbedBuilder[],
    files: toAttachments(cards),
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}

/** Fallback — image-only embeds (no accent color) + legacy action rows. */
export function buildFleetPanelEmbedPayload(options: {
  cards: FleetCardAttachment[];
  selectedWorkerId: WorkerId;
  presentWorkers: WorkerId[];
  slots: FleetSlot[];
  controlState: MusicPlayerControlState;
  controllable: boolean;
}) {
  const { cards, selectedWorkerId, presentWorkers, slots, controlState, controllable } =
    options;

  const embeds = cards.map((card) =>
    new EmbedBuilder().setImage(`attachment://${card.name}`),
  );

  return {
    content: null,
    embeds,
    files: toAttachments(cards),
    components: buildControlRows(
      selectedWorkerId,
      presentWorkers,
      slots,
      controlState,
      controllable,
    ),
    allowedMentions: { parse: [] as const },
  };
}

/** Controls-only edit for an existing V2 fleet panel. */
export function buildFleetPanelV2ControlsPayload(options: {
  cards: FleetCardAttachment[];
  selectedWorkerId: WorkerId;
  presentWorkers: WorkerId[];
  slots: FleetSlot[];
  controlState: MusicPlayerControlState;
  controllable: boolean;
}) {
  const payload = buildFleetPanelV2Payload(options);
  return {
    components: payload.components,
    flags: payload.flags,
  };
}

export function buildFleetPanelControlsOnlyPayload(options: {
  selectedWorkerId: WorkerId;
  presentWorkers: WorkerId[];
  slots: FleetSlot[];
  controlState: MusicPlayerControlState;
  controllable: boolean;
  useV2: boolean;
  cards?: FleetCardAttachment[];
}) {
  if (options.useV2 && options.cards?.length) {
    return buildFleetPanelV2ControlsPayload({
      cards: options.cards,
      selectedWorkerId: options.selectedWorkerId,
      presentWorkers: options.presentWorkers,
      slots: options.slots,
      controlState: options.controlState,
      controllable: options.controllable,
    });
  }

  return {
    components: buildControlRows(
      options.selectedWorkerId,
      options.presentWorkers,
      options.slots,
      options.controlState,
      options.controllable,
    ),
  };
}
