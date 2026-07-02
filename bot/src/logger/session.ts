import { getLoggerSettings } from '@/logger/db/loggerDb';
import { buildLoggerSetupUI } from '@/logger/ui/buildSetupUI';

const REFRESH_MS = 2 * 60 * 1000;

type PanelSession = {
  interval: ReturnType<typeof setInterval>;
  client: any;
  guild: any;
  channelId: string;
  userAvatar?: string;
};

const sessions = new Map<string, PanelSession>();

export async function refreshLoggerPanelMessage(
  client: any,
  guild: any,
  channelId: string,
  messageId: string,
  userAvatar?: string,
) {
  const settings = await getLoggerSettings(guild.id);
  const payload = buildLoggerSetupUI(client, guild, settings, userAvatar);
  const channel = guild.channels.cache.get(channelId) ?? (await guild.channels.fetch(channelId).catch(() => null));
  const message = await channel?.messages?.fetch(messageId).catch(() => null);
  if (!message?.editable) return false;
  await message.edit(payload);
  return true;
}

export function registerLoggerPanelSession(
  messageId: string,
  client: any,
  guild: any,
  channelId: string,
  userAvatar?: string,
) {
  clearLoggerPanelSession(messageId);

  const interval = setInterval(() => {
    refreshLoggerPanelMessage(client, guild, channelId, messageId, userAvatar).catch(() => {
      clearLoggerPanelSession(messageId);
    });
  }, REFRESH_MS);

  sessions.set(messageId, { interval, client, guild, channelId, userAvatar });
}

export function clearLoggerPanelSession(messageId: string) {
  const session = sessions.get(messageId);
  if (!session) return;
  clearInterval(session.interval);
  sessions.delete(messageId);
}

export async function touchLoggerPanelSession(messageId: string) {
  const session = sessions.get(messageId);
  if (!session) return;

  await refreshLoggerPanelMessage(
    session.client,
    session.guild,
    session.channelId,
    messageId,
    session.userAvatar,
  );

  clearInterval(session.interval);
  session.interval = setInterval(() => {
    refreshLoggerPanelMessage(
      session.client,
      session.guild,
      session.channelId,
      messageId,
      session.userAvatar,
    ).catch(() => clearLoggerPanelSession(messageId));
  }, REFRESH_MS);
}
