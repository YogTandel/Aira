import { logger } from '@/utils/logger';
import type { HoneypotAction } from './constants';
import { getHoneypotSettings, upsertHoneypotSettings, type HoneypotSettings } from './settings';
import { buildTrapMessagePayload } from './trapMessage';

/**
 * Edit the existing trap warning in-place, or post a new one if the stored
 * message is gone. Used when enabling and when refreshing UI for already-
 * configured servers (new softban-style Components V2 layout).
 */
export async function refreshTrapMessage(
  guild: any,
  settings?: HoneypotSettings,
): Promise<{ messageId: string | null; channelId: string | null }> {
  const cfg = settings ?? (await getHoneypotSettings(guild.id));
  if (!cfg.channelId) return { messageId: cfg.messageId, channelId: null };

  const channel =
    guild.channels.cache.get(cfg.channelId) ??
    (await guild.channels.fetch(cfg.channelId).catch(() => null));

  if (!channel?.isTextBased?.() || !('messages' in channel) || !('send' in channel)) {
    return { messageId: cfg.messageId, channelId: cfg.channelId };
  }

  const payload = buildTrapMessagePayload(cfg.action as HoneypotAction, cfg.triggerCount);
  let messageId = cfg.messageId;

  if (messageId) {
    try {
      const existing = await channel.messages.fetch(messageId);
      await existing.edit(payload);
      return { messageId, channelId: channel.id };
    } catch {
      // Message deleted or uneditable — post a fresh one below.
      messageId = null;
    }
  }

  try {
    const posted = await channel.send(payload);
    messageId = posted.id;
    await upsertHoneypotSettings(guild.id, { messageId });
    return { messageId, channelId: channel.id };
  } catch (err) {
    logger.warn(`[Honeypot] refresh trap message failed: ${(err as Error).message}`);
    return { messageId: cfg.messageId, channelId: channel.id };
  }
}
