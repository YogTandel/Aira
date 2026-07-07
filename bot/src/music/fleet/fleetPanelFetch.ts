import { getFleetPanelMessageId, getMusicSettings } from '@/music/db/musicDb';
import type { WorkerId } from '@/music/fleet/types';

async function fetchPanelChannel(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (!settings.panelChannelId) return null;

  const channel = await client.channels.fetch(settings.panelChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return null;

  return channel;
}

export async function fetchFleetPlayerPanelMessage(
  client: any,
  guildId: string,
  workerId: WorkerId,
) {
  const settings = await getMusicSettings(guildId);
  const messageId = getFleetPanelMessageId(settings, workerId);
  if (!messageId) return null;

  const channel = await fetchPanelChannel(client, guildId);
  if (!channel) return null;

  return channel.messages.fetch(messageId).catch(() => null);
}

/** @deprecated use fetchFleetPlayerPanelMessage */
export async function fetchUnifiedFleetPanelMessage(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (settings.panelMessageId) {
    const channel = await fetchPanelChannel(client, guildId);
    if (!channel) return null;
    return channel.messages.fetch(settings.panelMessageId).catch(() => null);
  }

  return fetchFleetPlayerPanelMessage(client, guildId, '0');
}

/** @deprecated use fetchFleetPlayerPanelMessage */
export async function fetchFleetPanelMessage(client: any, guildId: string, workerId?: WorkerId) {
  if (workerId) return fetchFleetPlayerPanelMessage(client, guildId, workerId);
  return fetchUnifiedFleetPanelMessage(client, guildId);
}
