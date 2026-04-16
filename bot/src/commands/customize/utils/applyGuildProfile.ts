import { logger } from '@/utils/logger';
import { ApplyGuildProfileOptions } from '@/types';

export async function applyGuildProfile({
  client,
  guildId,
  name,
  avatarUrl,
  bannerUrl,
}: ApplyGuildProfileOptions): Promise<void> {
  try {
    const body: {
      nick?: string | null;
      avatar?: string | null;
      banner?: string | null;
    } = {};

    if (name !== undefined) body.nick = name;

    if (avatarUrl !== undefined) {
      if (avatarUrl === null) {
        body.avatar = null;
      } else {
        const res = await fetch(avatarUrl);
        if (!res.ok) throw new Error(`Avatar fetch failed`);

        const buffer = Buffer.from(await res.arrayBuffer());

        if (buffer.length <= 256_000) {
          const base64 = buffer.toString('base64');
          const mime = res.headers.get('content-type') ?? 'image/png';
          body.avatar = `data:${mime};base64,${base64}`;
        } else {
          logger.warn('Avatar too large, skipped');
        }
      }
    }

    if (bannerUrl !== undefined) {
      if (bannerUrl === null) {
        body.banner = null;
      } else {
        const res = await fetch(bannerUrl);
        if (!res.ok) throw new Error(`Banner fetch failed`);

        const buffer = Buffer.from(await res.arrayBuffer());
        const base64 = buffer.toString('base64');
        const mime = res.headers.get('content-type') ?? 'image/png';

        body.banner = `data:${mime};base64,${base64}`;
      }
    }

    await new Promise((r) => setTimeout(r, 800));

    await client.rest.patch(`/guilds/${guildId}/members/@me`, { body });
  } catch (err) {
    logger.error(`Apply failed: ${err instanceof Error ? err.message : err}`);
  }
}
