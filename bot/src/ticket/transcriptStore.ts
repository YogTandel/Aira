import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';

import { logger } from '@/utils/logger';

const TRANSCRIPT_ID_RE = /^(\d{17,20})-([a-f0-9]{8})(?:\.html)?$/i;

/** Local directory for ticket HTML (persisted via Docker volume). */
export function getTranscriptDir() {
  return (
    process.env.TRANSCRIPT_DIR?.trim() ||
    path.resolve(process.cwd(), 'data', 'transcripts')
  );
}

export function normalizeTranscriptKey(raw: string) {
  const match = raw.trim().match(TRANSCRIPT_ID_RE);
  if (!match) return null;
  return `${match[1]}-${match[2].toLowerCase()}`;
}

export function transcriptFilePath(key: string) {
  const normalized = normalizeTranscriptKey(key);
  if (!normalized) return null;
  return path.join(getTranscriptDir(), `${normalized}.html`);
}

export async function saveTranscriptHtml(key: string, buffer: Buffer) {
  const normalized = normalizeTranscriptKey(key);
  if (!normalized) throw new Error(`Invalid transcript key: ${key}`);

  const dir = getTranscriptDir();
  await mkdir(dir, { recursive: true });
  const filePath = path.join(dir, `${normalized}.html`);
  await writeFile(filePath, buffer);
  logger.info(`[Ticket] Transcript saved locally: ${filePath}`);
  return filePath;
}

export async function readTranscriptHtml(key: string): Promise<Buffer | null> {
  const filePath = transcriptFilePath(key);
  if (!filePath) return null;
  try {
    return await readFile(filePath);
  } catch {
    return null;
  }
}
