import { nodes as configuredNodes, type LavalinkNodeConfig } from '@/config/nodes';

export type { LavalinkNodeConfig };

type RawLavalinkNode = {
  name?: string;
  id?: string;
  host: string;
  port: number | string;
  password?: string;
  authorization?: string;
  secure?: boolean;
  regions?: string[];
};

function normalizeNode(node: RawLavalinkNode, index: number): LavalinkNodeConfig | null {
  const host = node.host?.trim();
  const password = (node.password ?? node.authorization ?? '').trim();
  if (!host || !password) return null;
  const port = Number(node.port);
  if (!Number.isFinite(port) || port <= 0 || port > 65535) return null;

  return {
    name: (node.name ?? node.id)?.trim() || `node-${index + 1}`,
    host,
    port,
    password,
    secure: Boolean(node.secure),
    regions: node.regions,
  };
}

function parseNodesJson(raw: string): LavalinkNodeConfig[] | null {
  try {
    const parsed = JSON.parse(raw) as RawLavalinkNode[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    const nodes = parsed
      .map((node, index) => normalizeNode(node, index))
      .filter((node): node is LavalinkNodeConfig => Boolean(node));

    return nodes.length ? nodes : null;
  } catch {
    return null;
  }
}

/**
 * Audio nodes (NodeLink / Lavalink v4) — supports multiple nodes for failover.
 *
 * Priority (env wins so Render/external nodes need no code edit):
 * 1. `LAVALINK_NODES` JSON array
 * 2. `LAVALINK_*` (+ optional `LAVALINK_2_*` backup node)
 * 3. `src/config/nodes.ts` (Soundy-style file defaults — Docker/VPS path)
 *
 * Connection env names stay `LAVALINK_*` for Riffy compatibility; the server
 * behind each host can be NodeLink (self-hosted) or public Lavalink v4
 * (e.g. Serenetia free: host lavalinkv4.serenetia.com, port 443, secure true).
 */
function singleFromEnv(prefix: string, fallbackName: string, index: number): LavalinkNodeConfig | null {
  const hostKey = `${prefix}HOST`;
  const portKey = `${prefix}PORT`;
  const passKey = `${prefix}PASSWORD`;
  const nameKey = `${prefix}NAME`;
  const secureKey = `${prefix}SECURE`;
  const host = process.env[hostKey]?.trim();
  // Only treat as configured when host or password is explicitly set;
  // otherwise fall through to nodes.ts defaults (Docker `nodelink`).
  if (!host && !process.env[passKey]?.trim()) return null;
  return normalizeNode(
    {
      name: process.env[nameKey]?.trim() || fallbackName,
      host: host || 'localhost',
      port: process.env[portKey] ?? 2333,
      password: process.env[passKey] ?? '',
      secure: (process.env[secureKey] ?? 'false') === 'true',
    },
    index,
  );
}
function loadLavalinkNodes(): LavalinkNodeConfig[] {
  const fromJson = process.env.LAVALINK_NODES
    ? parseNodesJson(process.env.LAVALINK_NODES)
    : null;
  if (fromJson?.length) return fromJson;

  const primary = singleFromEnv('LAVALINK_', 'Main-Node', 0);
  const backup = singleFromEnv('LAVALINK_2_', 'Backup-Node', 1);
  const fromEnv = [primary, backup].filter(
    (node): node is LavalinkNodeConfig => Boolean(node),
  );
  if (fromEnv.length) return fromEnv;

  const fromFile = configuredNodes
    .map((node, index) => normalizeNode(node, index))
    .filter((node): node is LavalinkNodeConfig => Boolean(node));
  if (fromFile.length) return fromFile;

  const fallback = normalizeNode(
    {
      name: 'local',
      host: 'localhost',
      port: 2333,
      password: 'youshallnotpass',
      secure: false,
    },
    0,
  );
  return fallback ? [fallback] : [];
}

export const lavalinkNodes = loadLavalinkNodes();

/** Default search prefix when the query is not a URL */
type SearchPlatform = 'spsearch' | 'ytmsearch' | 'ytsearch' | 'scsearch';

const SEARCH_ALIASES: Record<string, SearchPlatform> = {
  spotify: 'spsearch',
  spsearch: 'spsearch',
  ytmsearch: 'ytmsearch',
  ytsearch: 'ytsearch',
  scsearch: 'scsearch',
};

function resolveSearchPlatform(): SearchPlatform {
  const raw = (process.env.LAVALINK_SEARCH_PLATFORM || 'spsearch').toLowerCase().trim();
  return SEARCH_ALIASES[raw] ?? 'spsearch';
}

export const LAVALINK_DEFAULT_SEARCH = resolveSearchPlatform();

export function getLavalinkNodeSummary() {
  return lavalinkNodes.map((n) => `${n.name}@${n.secure ? 'https' : 'http'}://${n.host}:${n.port}`);
}
