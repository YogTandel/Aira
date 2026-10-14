/**
 * Audio node file defaults (Lavalink-v4 protocol — NodeLink or Lavalink).
 * Env wins over this file (see `lavalink.ts`): `LAVALINK_NODES` JSON, or
 * `LAVALINK_*` (+ optional `LAVALINK_2_*` backup). Edit here only for
 * Docker/VPS defaults or extra failover nodes with secrets in `.env`.
 *
 * Docker VPS: host `nodelink` (compose service name)
 * Local without Docker: host `localhost`
 * Render free + public node: set LAVALINK_HOST/LAVALINK_PORT/LAVALINK_PASSWORD/
 * LAVALINK_SECURE in env and leave this file untouched.
 */
export type LavalinkNodeConfig = {
  name: string;
  host: string;
  port: number;
  password: string;
  secure: boolean;
  regions?: string[];
};

export const nodes: LavalinkNodeConfig[] = [
  {
    name: 'heavencloud',
    host: 'premium-de.heavencloud.in',
    port: 13005,
    password: process.env.LAVALINK_PASSWORD || 'change-me-set-LAVALINK_PASSWORD-env',
    secure: false,
  },
];
