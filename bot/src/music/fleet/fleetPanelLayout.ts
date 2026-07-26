import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { buildFleetSharedPanelComponents } from '@/music/fleet/buildFleetControls';
import type { MusicPlayerControlState } from '@/music/playerControls';
import {
  buildMusicardV2ControlsOnly,
  buildMusicardV2Payload,
  type MusicardActionRows,
} from '@/music/ui/buildMusicardV2';

export type FleetCardAttachment = {
  workerId: WorkerId;
  name: string;
  buffer: Buffer;
};

function buildPanelComponents(options: {
  controllable: boolean;
  controlState: MusicPlayerControlState;
}): MusicardActionRows {
  return buildFleetSharedPanelComponents(options) as MusicardActionRows;
}

/** Vertically stacked musicard containers + shared controls below. */
export function buildFleetPanelPayload(options: {
  cards: FleetCardAttachment[];
  controllable: boolean;
  controlState: MusicPlayerControlState;
}) {
  const { cards, controllable, controlState } = options;

  return buildMusicardV2Payload({
    files: cards.map((card) => ({ name: card.name, buffer: card.buffer })),
    components: buildPanelComponents({ controllable, controlState }),
  });
}

export function buildFleetPanelControlsOnlyPayload(options: {
  controllable: boolean;
  controlState: MusicPlayerControlState;
  /** Existing fleet-* attachment names so the gallery survives a controls-only edit. */
  fileNames: string[];
}) {
  return buildMusicardV2ControlsOnly({
    fileNames: options.fileNames,
    components: buildPanelComponents({
      controllable: options.controllable,
      controlState: options.controlState,
    }),
  });
}

export function fleetCardFileNames(workerIds: WorkerId[]) {
  return workerIds.map((workerId) => `fleet-${workerId}.png`);
}

export function fleetCardFileNamesFromSlots(slots: Array<Pick<FleetSlot, 'workerId'> | undefined>) {
  return slots
    .filter((slot): slot is Pick<FleetSlot, 'workerId'> => Boolean(slot?.workerId))
    .map((slot) => `fleet-${slot.workerId}.png`);
}
