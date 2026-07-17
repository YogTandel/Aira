import { setGreetingSettings } from '@/greeting/db/greetingDb';
import type { GreetingMessageConfig, GreetingMessageType } from '@/greeting/types';

export type GreetingDashboardPatch = Partial<GreetingMessageConfig>;

export type GreetingDashboardSaveBody = {
  welcome?: GreetingDashboardPatch;
  farewell?: GreetingDashboardPatch;
};

function normalizeType(value: unknown): GreetingMessageType | undefined {
  if (value === 'simple' || value === 'container' || value === 'embed') return value;
  return undefined;
}

function normalizePatch(raw: GreetingDashboardPatch): GreetingDashboardPatch {
  const patch: GreetingDashboardPatch = {};

  if (typeof raw.enabled === 'boolean') patch.enabled = raw.enabled;
  if (raw.channelId !== undefined) patch.channelId = raw.channelId;
  const type = normalizeType(raw.type);
  if (type) patch.type = type;
  if (raw.content !== undefined) patch.content = raw.content;
  if (typeof raw.autoDelete === 'number') {
    patch.autoDelete = Math.max(0, Math.min(120, Math.floor(raw.autoDelete)));
  }
  if (raw.title !== undefined) patch.title = raw.title;
  if (raw.description !== undefined) patch.description = raw.description;
  if (raw.color !== undefined) patch.color = raw.color;
  if (raw.thumbnail !== undefined) patch.thumbnail = raw.thumbnail;
  if (raw.image !== undefined) patch.image = raw.image;
  if (raw.footer !== undefined) patch.footer = raw.footer;

  return patch;
}

export async function saveGreetingDashboardSettings(
  guildId: string,
  body: GreetingDashboardSaveBody,
) {
  const updates: { welcome?: GreetingDashboardPatch; farewell?: GreetingDashboardPatch } = {};

  if (body.welcome) updates.welcome = normalizePatch(body.welcome);
  if (body.farewell) updates.farewell = normalizePatch(body.farewell);

  if (Object.keys(updates).length) {
    await setGreetingSettings(guildId, updates);
  }
}
