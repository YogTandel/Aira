export type LavalinkNodeConfig = {
  name: string;
  host: string;
  port: number;
  password: string;
  secure: boolean;
  regions?: string[];
};

type RawLavalinkNode = {
  name?: string;
  host: string;
  port: number | string;
  password: string;
  secure?: boolean;
  regions?: string[];
};

function normalizeNode(node: RawLavalinkNode, index: number): LavalinkNodeConfig {
  return {
    name: node.name?.trim() || `node-${index + 1}`,
    host: node.host.trim(),
    port: Number(node.port),
    password: node.password,
    secure: Boolean(node.secure),
    regions: node.regions,
  };
}

function parseNodesJson(raw: string): LavalinkNodeConfig[] | null {
  try {
    const parsed = JSON.parse(raw) as RawLavalinkNode[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    return parsed
      .filter((node) => node?.host && node?.password)
      .map((node, index) => normalizeNode(node, index));
  } catch {
    return null;
  }
}

/**
 * Lavalink nodes — supports multiple nodes for failover.
 *
 * Option A (recommended): LAVALINK_NODES JSON array
 * Option B: single local node via LAVALINK_HOST / PORT / PASSWORD / SECURE
 */
function loadLavalinkNodes(): LavalinkNodeConfig[] {
  const fromJson = process.env.LAVALINK_NODES
    ? parseNodesJson(process.env.LAVALINK_NODES)
    : null;

  if (fromJson?.length) return fromJson;

  return [
    normalizeNode(
      {
        name: process.env.LAVALINK_NAME || 'local',
        host: process.env.LAVALINK_HOST || 'localhost',
        port: process.env.LAVALINK_PORT || 2333,
        password: process.env.LAVALINK_PASSWORD || 'youshallnotpass',
        secure: process.env.LAVALINK_SECURE === 'true',
      },
      0,
    ),
  ];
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
  const raw = (process.env.LAVALINK_SEARCH_PLATFORM || 'ytmsearch').toLowerCase().trim();
  return SEARCH_ALIASES[raw] ?? 'ytmsearch';
}

export const LAVALINK_DEFAULT_SEARCH = resolveSearchPlatform();

export function getLavalinkNodeSummary() {
  return lavalinkNodes.map((n) => `${n.name}@${n.secure ? 'https' : 'http'}://${n.host}:${n.port}`);
}
