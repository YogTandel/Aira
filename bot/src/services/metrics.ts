import { db } from '@/db';

export async function measureDB(): Promise<number> {
  const start = Date.now();

  try {
    await db.execute('SELECT 1');
    return Date.now() - start;
  } catch {
    return -1;
  }
}

export async function measureAPI(): Promise<number> {
  const start = Date.now();

  try {
    await fetch('https://api.github.com', {
      headers: { 'User-Agent': 'Aira-Bot' },
    });
    return Date.now() - start;
  } catch {
    return -1;
  }
}
