import type { Client } from '@libsql/client';

import { logger } from '@/utils/logger';

type ColumnMigration = {
  table: string;
  column: string;
  sql: string;
};

const TABLE_MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS f1_prediction_rounds (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    season TEXT NOT NULL,
    round TEXT NOT NULL,
    race_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    opened_by TEXT,
    opened_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    closed_at TEXT,
    scored_at TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS f1_rounds_guild_season_round ON f1_prediction_rounds (guild_id, season, round)`,
  `CREATE INDEX IF NOT EXISTS f1_rounds_guild_idx ON f1_prediction_rounds (guild_id)`,
  `CREATE TABLE IF NOT EXISTS f1_predictions (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    season TEXT NOT NULL,
    round TEXT NOT NULL,
    user_id TEXT NOT NULL,
    p1 TEXT NOT NULL,
    p2 TEXT NOT NULL,
    p3 TEXT NOT NULL,
    super_hit TEXT NOT NULL,
    super_flop TEXT NOT NULL,
    wild TEXT NOT NULL,
    p1_driver_id TEXT,
    p2_driver_id TEXT,
    p3_driver_id TEXT,
    super_hit_driver_id TEXT,
    super_flop_driver_id TEXT,
    wild_driver_id TEXT,
    points INTEGER NOT NULL DEFAULT 0,
    breakdown TEXT,
    submitted_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    scored_at TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS f1_predictions_guild_round_user ON f1_predictions (guild_id, season, round, user_id)`,
  `CREATE INDEX IF NOT EXISTS f1_predictions_guild_idx ON f1_predictions (guild_id)`,
  `CREATE TABLE IF NOT EXISTS f1_prediction_totals (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    season TEXT NOT NULL,
    total_points INTEGER NOT NULL DEFAULT 0,
    races_scored INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS f1_totals_guild_user_season ON f1_prediction_totals (guild_id, user_id, season)`,
];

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
  for (const sqlStmt of TABLE_MIGRATIONS) {
    await client.execute(sqlStmt);
  }

  for (const migration of COLUMN_MIGRATIONS) {
    if (await hasColumn(client, migration.table, migration.column)) {
      continue;
    }

    await client.execute(migration.sql);
    logger.success(`[DB] Added ${migration.table}.${migration.column}`);
  }
}
