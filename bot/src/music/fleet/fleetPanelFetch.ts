import { getMusicSettings } from '@/music/db/musicDb';
import type { WorkerId } from '@/music/fleet/types';

export async function fetchUnifiedFleetPanelMessage(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (!settings.panelMessageId || !settings.panelChannelId) return null;

  const channel = await client.channels.fetch(settings.panelChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return null;

  return channel.messages.fetch(settings.panelMessageId).catch(() => null);
}

/** @deprecated use fetchUnifiedFleetPanelMessage */
export async function fetchFleetPanelMessage(client: any, guildId: string, _workerId?: WorkerId) {
  return fetchUnifiedFleetPanelMessage(client, guildId);
}
