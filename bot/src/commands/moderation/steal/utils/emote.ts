/**
 * Emote fetch helpers (ported from DinkDonk Bot).
 * Supports Discord CDN images and 7TV GraphQL/CDN.
 */

export async function fetchEmoteImageBuffer(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
        + '(KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch emote/sticker: ${response.status}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

export async function fetchSingular7tvEmote(emoteId: string) {
  if (!emoteId) throw new Error('Empty emote ID provided');

  const response = await fetch('https://7tv.io/v3/gql', {
    method: 'POST',
    headers: {
      accept: '*/*',
      'content-type': 'application/json',
      Referer: 'https://7tv.app/',
    },
    body: JSON.stringify({
      operationName: 'Emote',
      variables: { id: emoteId },
      query:
        'query Emote($id: ObjectID!) {\n  emote(id: $id) {\n    id\n    name\n    animated\n    host {\n      url\n      files { name format width height size }\n    }\n  }\n}',
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch 7TV emote: ${response.status}`);
  }

  const responseData = (await response.json()) as {
    data?: { emote?: { name: string; id: string; animated: boolean } };
  };

  if (!responseData.data?.emote) {
    throw new Error('Failed to fetch emote from 7TV');
  }

  const { name, id, animated } = responseData.data.emote;
  return {
    name,
    id,
    animated,
    url: `https://cdn.7tv.app/emote/${id}/`,
  };
}

export async function fetch7tvEmoteImageBuffer(emote: {
  name: string;
  id: string;
  animated: boolean;
  url: string;
}): Promise<Buffer> {
  const sizes = ['4x', '3x', '2x', '1x'];
  const extension = emote.animated ? 'gif' : 'png';
  const MAX_DISCORD_EMOJI_SIZE = 256 * 1024;

  for (const size of sizes) {
    const url = `${emote.url}${size}.${extension}`;
    try {
      const response = await fetch(url);
      if (!response.ok) continue;

      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.byteLength <= MAX_DISCORD_EMOJI_SIZE) return buffer;
    } catch {
      continue;
    }
  }

  throw new Error('Emote is too large to upload to Discord');
}

/** Discord emoji name rules: 2–32 chars, alphanumeric + underscore. */
export function cleanEmojiName(name: string): string {
  return name.replace(/[^\w]/g, '').padEnd(2, '_').slice(0, 32);
}

export function parseDiscordEmoji(
  input: string,
): { name: string; id: string; animated: boolean } | null {
  const match = input.trim().match(/^<(a?):(\w+):(\d{17,20})>$/);
  if (!match) return null;
  return {
    animated: match[1] === 'a',
    name: match[2],
    id: match[3],
  };
}

export function is7tvEmoteUrl(input: string): boolean {
  return /^https?:\/\/(?:www\.)?7tv\.app\/emotes\/[a-zA-Z0-9]+$/i.test(input.trim());
}

export function extract7tvEmoteId(input: string): string | null {
  const match = input.trim().match(/(?:https?:\/\/)?(?:www\.)?7tv\.app\/emotes\/([a-zA-Z0-9]+)/i);
  return match?.[1] ?? null;
}
