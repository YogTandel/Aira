import sharp from 'sharp';
import { createWorker, type Worker } from 'tesseract.js';
import { logger } from '@/utils/logger';
import { OCR_TIMEOUT_MS } from './constants';

let workerPromise: Promise<Worker> | null = null;
let workerBroken = false;

async function getWorker(): Promise<Worker> {
  if (workerBroken) {
    workerPromise = null;
    workerBroken = false;
  }

  if (!workerPromise) {
    workerPromise = createWorker('eng', 1, {
      logger: () => {},
      // Without this, tesseract throws into the process (uncaught) on bad images.
      errorHandler: (err) => {
        logger.warn(`[ScamShield] OCR worker error: ${String(err)}`);
      },
    }).catch((err) => {
      workerPromise = null;
      workerBroken = true;
      throw err;
    });
  }

  return workerPromise;
}

/** Normalize to a small PNG so tesseract can always decode (webp/gif/odd formats fail otherwise). */
async function toOcrPng(imageBuffer: Buffer): Promise<Buffer | null> {
  try {
    return await sharp(imageBuffer, { animated: false, failOn: 'none' })
      .rotate()
      .resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer();
  } catch {
    return null;
  }
}

async function terminateWorker(): Promise<void> {
  const pending = workerPromise;
  workerPromise = null;
  workerBroken = true;
  if (!pending) return;
  try {
    const worker = await pending;
    await worker.terminate();
  } catch {
    /* ignore */
  }
}

/**
 * OCR with hard timeout — returns null on failure/timeout (allow message).
 * Never lets tesseract throw uncaught into the process.
 */
export async function extractTextFromImage(imageBuffer: Buffer): Promise<string | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;

  try {
    const png = await toOcrPng(imageBuffer);
    if (!png) return null;

    const work = (async () => {
      try {
        const worker = await getWorker();
        const result = await worker.recognize(png);
        if (timedOut) return null;
        return (result?.data?.text || '').trim();
      } catch (err) {
        logger.warn(`[ScamShield] OCR recognize failed: ${(err as Error).message ?? err}`);
        // Recreate worker next time — bad state after failed load/recognize.
        void terminateWorker();
        return null;
      }
    })();

    // Attach a no-op catch so a late reject after timeout cannot become unhandledRejection.
    void work.catch(() => null);

    const text = await Promise.race([
      work,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          timedOut = true;
          resolve(null);
        }, OCR_TIMEOUT_MS);
      }),
    ]);

    return text;
  } catch (err) {
    logger.warn(`[ScamShield] OCR extract failed: ${(err as Error).message ?? err}`);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
