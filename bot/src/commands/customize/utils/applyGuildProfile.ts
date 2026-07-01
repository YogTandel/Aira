import { enqueueProfileUpdate } from '@/utils/profileQueue';
import { ApplyGuildProfileOptions } from '@/types';

/** @deprecated Use enqueueProfileUpdate via saveGuildProfile */
export async function applyGuildProfile({
  client,
  guildId,
  name,
  avatarUrl,
  bannerUrl,
}: ApplyGuildProfileOptions): Promise<void> {
  enqueueProfileUpdate({ client, guildId, name, avatarUrl, bannerUrl });
}
