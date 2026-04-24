import { FIELD_MAP } from './whitelistService';

/**
 * DB → UI KEYS
 */
export function mapWhitelistToKeys(data: any): string[] {
  if (!data) return [];

  const keys: string[] = [];

  for (const key in FIELD_MAP) {
    const dbField = FIELD_MAP[key];

    if (data[dbField]) {
      keys.push(key);
    }
  }

  return keys;
}
