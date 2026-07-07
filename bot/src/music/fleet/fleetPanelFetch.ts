import { getMusicSettings, getFleetPanelMessageId } from '@/music/db/musicDb';
import type { WorkerId } from '@/music/fleet/types';

export async function fetchFleetPanelMessage(client: any, guildId: string, workerId: WorkerId) {
  const settings = await getMusicSettings(guildId);
  const messageId = getFleetPanelMessageId(settings, workerId);
  if (!messageId || !settings.panelChannelId) return null;

  const channel = await client.channels.fetch(settings.panelChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return null;

  return channel.messages.fetch(messageId).catch(() => null);
}

export async function fetchFleetPanelMessages(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (!settings.panelChannelId) return new Map<WorkerId, any>();

  const channel = await client.channels.fetch(settings.panelChannelId).catch(() => null);
  if (!channel?.isTextBased?.()) return new Map<WorkerId, any>();

  const result = new Map<WorkerId, any>();
  for (const [workerId, messageId] of Object.entries(settings.panelMessageIds)) {
    if (!messageId) continue;
    const message = await channel.messages.fetch(messageId).catch(() => null);
    if (message) result.set(workerId as WorkerId, message);
  }

  return result;
}
