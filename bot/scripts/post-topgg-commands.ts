/**
 * Push slash commands to top.gg via API (more reliable than paste import).
 *
 * 1. top.gg → your bot → Settings → API → create a **Project / Commands** token
 * 2. Add to bot/.env:  TOPGG_TOKEN=your_token
 * 3. Run:  bun run scripts/post-topgg-commands.ts
 *
 * Uses cleaned Discord-compatible payloads from topgg-commands-clean.json
 * (or regenerates from loaded commands).
 */
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const token = process.env.TOPGG_TOKEN?.trim();
if (!token) {
  console.error('Missing TOPGG_TOKEN in .env');
  console.error('Get it from top.gg bot dashboard → API / Authorization');
  process.exit(1);
}

const file =
  process.argv[2] ??
  path.join(import.meta.dir, '..', 'topgg-commands-clean.json');

const body = await readFile(file, 'utf8');
JSON.parse(body); // validate

const res = await fetch('https://top.gg/api/v1/projects/@me/commands', {
  method: 'PUT',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body,
});

if (res.status === 204 || res.ok) {
  const count = (JSON.parse(body) as unknown[]).length;
  console.log(`OK — posted ${count} commands to top.gg (${res.status})`);
  process.exit(0);
}

const errText = await res.text().catch(() => '');
console.error(`Failed ${res.status}: ${errText.slice(0, 500)}`);
process.exit(1);
