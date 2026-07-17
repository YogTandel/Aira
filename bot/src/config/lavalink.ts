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

  return {
    name: (node.name ?? node.id)?.trim() || `node-${index + 1}`,
    host,
    port: Number(node.port),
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
 * Priority:
 * 1. `src/config/nodes.ts` (edit this to add nodes — Soundy-style)
 * 2. `LAVALINK_NODES` JSON env
 * 3. Single node from `LAVALINK_*` env
 *
 * Connection env names stay `LAVALINK_*` for Riffy compatibility; the server
 * behind each host is NodeLink in the Docker stack.
 */
function loadLavalinkNodes(): LavalinkNodeConfig[] {
  const fromFile = configuredNodes
    .map((node, index) => normalizeNode(node, index))
    .filter((node): node is LavalinkNodeConfig => Boolean(node));

  if (fromFile.length) return fromFile;

  const fromJson = process.env.LAVALINK_NODES
    ? parseNodesJson(process.env.LAVALINK_NODES)
    : null;

  if (fromJson?.length) return fromJson;

  const fallback = normalizeNode(
    {
      name: process.env.LAVALINK_NAME || 'local',
      host: process.env.LAVALINK_HOST || 'localhost',
      port: process.env.LAVALINK_PORT || 2333,
      password: process.env.LAVALINK_PASSWORD || 'youshallnotpass',
      secure: process.env.LAVALINK_SECURE === 'true',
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
