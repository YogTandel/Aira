import { SITE } from '@/lib/site';

/** Cloudinary cloud name (public). Set VITE_CLOUDINARY_CLOUD_NAME in dashboard env. */
export const CLOUDINARY_CLOUD_NAME = SITE.cloudinaryCloudName;

/** Folder + public id prefix used by the bot when uploading ticket HTML. */
export const TRANSCRIPT_FOLDER = 'aira-transcripts';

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

/** Canonical Cloudinary raw URL for a transcript id (`guildId-shortId`). */
export function buildTranscriptStorageUrl(transcriptId: string) {
  if (!CLOUDINARY_CLOUD_NAME) return null;
  const parsed = parseTranscriptId(transcriptId);
  if (!parsed) return null;
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/raw/upload/${TRANSCRIPT_FOLDER}/${parsed.id}.html`;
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
      error: CLOUDINARY_CLOUD_NAME
        ? 'Invalid transcript link.'
        : 'Transcript storage is not configured.',
      url: null,
    };
  }

  try {
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) {
      return {
        ok: false,
        error:
          res.status === 404
            ? 'Transcript not found. It may still be uploading, or this ticket was closed before website storage was enabled.'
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
      error: 'Failed to reach transcript storage. Try again in a moment.',
      url,
    };
  }
}
