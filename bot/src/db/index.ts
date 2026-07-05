import { env } from '@/config/env';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';

import { runPendingMigrations } from '@/db/migrate';

export const libsqlClient = createClient({
  url: env.TURSO_DATABASE_URL!,
  authToken: env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(libsqlClient);

export async function initDb(): Promise<void> {
  await runPendingMigrations(libsqlClient);
}
