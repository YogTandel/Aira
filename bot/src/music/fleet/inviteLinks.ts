import { PermissionFlagsBits } from 'discord.js';

import { env } from '@/config/env';
import type { WorkerId } from '@/music/fleet/types';
import { WORKER_IDS } from '@/music/fleet/types';
import { isPlayerConfigured, playerBotId, playerLabel } from '@/music/fleet/guildWorkers';

/** SET_VOICE_CHANNEL_STATUS — not in all discord.js PermissionFlagsBits builds yet */
const SET_VOICE_CHANNEL_STATUS = 1n << 48n;

const FLEET_WORKER_PERMISSIONS = (
  PermissionFlagsBits.ViewChannel |
  PermissionFlagsBits.Connect |
  PermissionFlagsBits.Speak |
  SET_VOICE_CHANNEL_STATUS
).toString();

export function playerInviteClientId(playerId: WorkerId): string {
  if (playerId === '0') return env.CLIENT_ID;

  const byWorker: Record<string, string | undefined> = {
    '1': process.env.WORKER_1_CLIENT_ID?.trim() || env.WORKER_1_BOT_ID,
    '2': process.env.WORKER_2_CLIENT_ID?.trim() || env.WORKER_2_BOT_ID,
    '3': process.env.WORKER_3_CLIENT_ID?.trim() || env.WORKER_3_BOT_ID,
  };

  return byWorker[playerId] || playerBotId(playerId);
}

export function buildFleetWorkerInviteUrl(playerId: WorkerId) {
  const clientId = playerInviteClientId(playerId);
  if (!clientId) return null;

  const params = new URLSearchParams({
    client_id: clientId,
    permissions: FLEET_WORKER_PERMISSIONS,
    scope: 'bot applications.commands',
  });

  return `https://discord.com/oauth2/authorize?${params.toString()}`;
}

export type FleetWorkerInviteRow = {
  playerId: WorkerId;
  label: string;
  inGuild: boolean;
  inviteUrl: string | null;
};

export function buildFleetWorkerInviteRows(present: WorkerId[]): FleetWorkerInviteRow[] {
  return WORKER_IDS.filter((id) => isPlayerConfigured(id)).map((playerId) => ({
    playerId,
    label: playerLabel(playerId),
    inGuild: present.includes(playerId),
    inviteUrl: buildFleetWorkerInviteUrl(playerId),
  }));
}
