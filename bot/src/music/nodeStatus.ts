import { lavalinkNodes } from '@/config/lavalink';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';

export type LavalinkNodeStatus = {
  name: string;
  host: string;
  port: number;
  secure: boolean;
  connected: boolean;
  httpOk: boolean;
  httpMs: number | null;
  players: number;
  playingPlayers: number;
  uptimeMs: number;
  memoryUsedMb: number;
  memoryAllocatedMb: number;
  cpuCores: number;
  systemLoad: number;
  lavalinkLoad: number;
  version: string | null;
};

function formatBytesToMb(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Math.round((bytes / 1024 / 1024) * 10) / 10;
}

async function pingNodeHttp(node: (typeof lavalinkNodes)[number]): Promise<{
  ok: boolean;
  ms: number | null;
  version: string | null;
}> {
  const protocol = node.secure ? 'https' : 'http';
  const url = `${protocol}://${node.host}:${node.port}/version`;
  const start = Date.now();

  try {
    const res = await fetch(url, {
      headers: { Authorization: node.password },
      signal: AbortSignal.timeout(4_000),
    });
    const ms = Date.now() - start;
    if (!res.ok) return { ok: false, ms, version: null };
    const version = (await res.text()).trim() || null;
    return { ok: true, ms, version };
  } catch {
    return { ok: false, ms: null, version: null };
  }
}

export async function collectLavalinkNodeStatuses(client: any): Promise<LavalinkNodeStatus[]> {
  const connected = new Map(
    getConnectedLavalinkNodes(client).map((node: any) => [String(node.name), node]),
  );

  const rows: LavalinkNodeStatus[] = [];

  for (const cfg of lavalinkNodes) {
    const live = connected.get(cfg.name) as any | undefined;
    const http = await pingNodeHttp(cfg);
    const stats = live?.stats;

    rows.push({
      name: cfg.name,
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      connected: Boolean(live?.connected),
      httpOk: http.ok,
      httpMs: http.ms,
      players: Number(stats?.players ?? 0),
      playingPlayers: Number(stats?.playingPlayers ?? 0),
      uptimeMs: Number(stats?.uptime ?? 0),
      memoryUsedMb: formatBytesToMb(Number(stats?.memory?.used ?? 0)),
      memoryAllocatedMb: formatBytesToMb(Number(stats?.memory?.allocated ?? 0)),
      cpuCores: Number(stats?.cpu?.cores ?? 0),
      systemLoad: Number(stats?.cpu?.systemLoad ?? 0),
      // NodeLink reports processLoad; Lavalink reports lavalinkLoad.
      lavalinkLoad: Number(stats?.cpu?.processLoad ?? stats?.cpu?.lavalinkLoad ?? 0),
      version: http.version,
    });
  }

  return rows;
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0s';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins) parts.push(`${mins}m`);
  if (secs || !parts.length) parts.push(`${secs}s`);
  return parts.join(' ');
}
