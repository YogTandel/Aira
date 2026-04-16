import { env } from '@/config/env';

export function isDev(userId: string): boolean {
  return env.DEVS_IDS.includes(userId);
}
