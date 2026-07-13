import { SITE } from '@/lib/site';

const TRANSCRIPT_ID_RE = /^(\d{17,20})-([a-f0-9]{8})$/i;

export function parseTranscriptId(raw: string | undefined) {
  if (!raw) return null;
  const match = raw.trim().match(TRANSCRIPT_ID_RE);
  if (!match) return null;
  return {
    guildId: match[1],
    shortId: match[2].toLowerCase(),
    id: `${match[1]}-${match[2].toLowerCase()}`,
  };
}

/** Public ngrok (or tunnel) base that proxies to the bot transcript files. */
export function buildTranscriptStorageUrl(transcriptId: string) {
  const base = SITE.transcriptBaseUrl;
  if (!base) return null;
  const parsed = parseTranscriptId(transcriptId);
  if (!parsed) return null;
  return `${base}/transcripts/${parsed.id}.html`;
}

export async function fetchTranscriptHtml(
  transcriptId: string,
): Promise<
  { ok: true; html: string; url: string } | { ok: false; error: string; url: string | null }
> {
  const url = buildTranscriptStorageUrl(transcriptId);
  if (!url) {
    return {
      ok: false,
      error: SITE.transcriptBaseUrl
        ? 'Invalid transcript link.'
        : 'Transcript storage is not configured (set VITE_TRANSCRIPT_BASE_URL).',
      url: null,
    };
  }

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        // Free ngrok interstitial otherwise blocks browser fetch
        'ngrok-skip-browser-warning': 'true',
      },
    });
    if (!res.ok) {
      return {
        ok: false,
        error:
          res.status === 404
            ? 'Transcript not found. It may still be saving, or this ticket was closed before local storage was enabled.'
            : `Could not load transcript (${res.status}).`,
        url,
      };
    }
    const html = await res.text();
    if (!html.trim()) {
      return { ok: false, error: 'Transcript file is empty.', url };
    }
    return { ok: true, html, url };
  } catch {
    return {
      ok: false,
      error: 'Failed to reach transcript storage. Check that ngrok/VPS is online.',
      url,
    };
  }
}
