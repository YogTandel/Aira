/**
 * Lavalink node list (Soundy-style).
 * Edit this file to add failover / extra nodes.
 *
 * Prefer env for secrets so passwords stay in `.env`, not git.
 *
 * Docker VPS: host `lavalink` (compose service name)
 * Local without Docker: host `localhost`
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
    name: process.env.LAVALINK_NAME?.trim() || 'Main-Node',
    host: process.env.LAVALINK_HOST?.trim() || 'lavalink',
    port: Number(process.env.LAVALINK_PORT || 2333),
    password: process.env.LAVALINK_PASSWORD || 'youshallnotpass',
    secure: process.env.LAVALINK_SECURE === 'true',
  },

  // Uncomment / duplicate to add more nodes:
  // {
  //   name: 'Backup',
  //   host: 'lavalink.clipwaveapp.in',
  //   port: 443,
  //   password: process.env.LAVALINK_BACKUP_PASSWORD || 'change-me',
  //   secure: true,
  // },
];
