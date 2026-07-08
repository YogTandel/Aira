const DISCORD_BOT_UA =
  'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)';

async function fetchFixer(url: string): Promise<void> {
  await fetch(url, {
    method: 'GET',
    headers: { 'User-Agent': DISCORD_BOT_UA, Accept: 'text/html' },
    signal: AbortSignal.timeout(8_000),
    redirect: 'follow',
  });
}

/** Warm fixer pages before Discord requests them (all platforms). */
export function prefetchFixerUrls(urls: string[]): void {
  for (const url of urls) {
    void fetchFixer(url).catch(() => undefined);
  }
}

/** Wait up to maxMs for prefetch; avoids blocking the reply for too long. */
export async function prefetchFixerUrlsAwait(urls: string[], maxMs = 2_500): Promise<void> {
  if (!urls.length) return;
  await Promise.race([
    Promise.all(urls.map((url) => fetchFixer(url).catch(() => undefined))),
    new Promise<void>((resolve) => setTimeout(resolve, maxMs)),
  ]);
}

export async function waitForMessageEmbed(
  client: { on: Function; off: Function },
  message: { id: string; channel?: { messages?: { fetch: (id: string) => Promise<any> } }; embeds?: unknown[] },
  timeoutMs = 8_000,
): Promise<boolean> {
  if (message.embeds?.length) return true;

  let resolved = false;

  return new Promise((resolve) => {
    const finish = (value: boolean) => {
      if (resolved) return;
      resolved = true;
      cleanup();
      resolve(value);
    };

    const onUpdate = (oldMsg: { id: string; embeds?: unknown[] }, newMsg: { id: string; embeds?: unknown[] }) => {
      if (newMsg.id !== message.id) return;
      const before = oldMsg.embeds?.length ?? 0;
      const after = newMsg.embeds?.length ?? 0;
      if (after > before) {
        finish(true);
      }
    };

    const timer = setTimeout(async () => {
      try {
        const fresh = await message.channel?.messages?.fetch(message.id);
        finish((fresh?.embeds?.length ?? 0) > 0);
      } catch {
        finish(false);
      }
    }, timeoutMs);

    function cleanup() {
      clearTimeout(timer);
      client.off('messageUpdate', onUpdate);
    }

    client.on('messageUpdate', onUpdate);
  });
}
