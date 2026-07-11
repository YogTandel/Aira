import { env } from '@/config/env';

/** Bot developers from DEVS_IDS (empty entries ignored). */
export function isBotDeveloper(userId: string): boolean {
  return env.DEVS_IDS.filter(Boolean).includes(userId);
}
