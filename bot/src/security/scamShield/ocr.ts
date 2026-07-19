import { createWorker } from 'tesseract.js';
import { OCR_TIMEOUT_MS } from './constants';

let workerPromise: Promise<Awaited<ReturnType<typeof createWorker>>> | null = null;

async function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker('eng', 1, {
      logger: () => {},
    }).catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

/** OCR with hard timeout — returns null on failure/timeout (allow message). */
export async function extractTextFromImage(imageBuffer: Buffer): Promise<string | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const work = (async () => {
      const worker = await getWorker();
      const result = await worker.recognize(imageBuffer);
      return (result?.data?.text || '').trim();
    })();

    const text = await Promise.race([
      work,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), OCR_TIMEOUT_MS);
      }),
    ]);

    return text;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
