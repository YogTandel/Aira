import type { Client } from '@libsql/client';

import { logger } from '@/utils/logger';

type ColumnMigration = {
  table: string;
  column: string;
  sql: string;
};

const COLUMN_MIGRATIONS: ColumnMigration[] = [
  {
    table: 'music_settings',
    column: 'panel_mode',
    sql: `ALTER TABLE music_settings ADD COLUMN panel_mode TEXT NOT NULL DEFAULT 'standard'`,
  },
];

function rowColumnName(row: Record<string, unknown>): string | null {
  const name = row.name ?? row.Name;
  return typeof name === 'string' ? name : null;
}

async function hasColumn(client: Client, table: string, column: string): Promise<boolean> {
  const result = await client.execute(`PRAGMA table_info(${table})`);
  return result.rows.some((row) => rowColumnName(row as Record<string, unknown>) === column);
}

export async function runPendingMigrations(client: Client): Promise<void> {
  for (const migration of COLUMN_MIGRATIONS) {
    if (await hasColumn(client, migration.table, migration.column)) {
      continue;
    }

    await client.execute(migration.sql);
    logger.success(`[DB] Added ${migration.table}.${migration.column}`);
  }
}
