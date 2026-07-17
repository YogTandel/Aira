// RENAME/copy entries into nodes.ts and update for your fleet.
// Soundy-style: add as many NodeLink (or Lavalink v4) nodes as you want for failover.

import type { LavalinkNodeConfig } from '@/config/nodes';

export const exampleNodes: LavalinkNodeConfig[] = [
  {
    name: 'Main-Node',
    host: 'nodelink',
    port: 2333,
    password: 'youshallnotpass',
    secure: false,
  },
  {
    name: 'Backup',
    host: 'localhost',
    port: 2333,
    password: 'youshallnotpass',
    secure: false,
  },
];
