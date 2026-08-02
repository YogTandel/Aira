import { githubNotifyConfig } from '@/github/config';
import type { GithubWatchKind } from '@/db/schema';

export type GithubApiEvent = {
  id: string;
  type: string;
  actor: { login: string; avatar_url?: string };
  repo: { name: string };
  payload: Record<string, any>;
  created_at?: string;
};

export type GithubRepoDetails = {
  description?: string | null;
  stargazers_count?: number;
  forks_count?: number;
  language?: string | null;
  private?: boolean;
};

function eventsPath(kind: GithubWatchKind, target: string) {
  if (kind === 'repo') return `/repos/${target}/events`;
  if (kind === 'org') return `/orgs/${target}/events`;
  return `/users/${target}/events/public`;
}

export async function githubGet<T = unknown>(
  path: string,
  etag?: string | null,
): Promise<{ status: number; etag?: string; data?: T }> {
  const headers: Record<string, string> = {
    'User-Agent': githubNotifyConfig.userAgent,
    Accept: 'application/vnd.github+json',
  };
  if (etag) headers['If-None-Match'] = etag;
  if (githubNotifyConfig.token) {
    headers.Authorization = `Bearer ${githubNotifyConfig.token}`;
  }

  try {
    const res = await fetch(`https://api.github.com${path}`, { headers });
    if (res.status === 304) return { status: 304 };

    const text = await res.text();
    let data: T | undefined;
    try {
      data = text ? (JSON.parse(text) as T) : undefined;
    } catch {
      data = undefined;
    }

    return {
      status: res.status,
      etag: res.headers.get('etag') ?? undefined,
      data,
    };
  } catch {
    return { status: 0 };
  }
}

export async function fetchGithubEvents(
  kind: GithubWatchKind,
  target: string,
  etag?: string | null,
) {
  return githubGet<GithubApiEvent[]>(eventsPath(kind, target), etag);
}

export async function fetchRepoDetails(fullName: string) {
  const result = await githubGet<GithubRepoDetails>(`/repos/${fullName}`);
  return result.status === 200 ? result.data ?? null : null;
}

export async function verifyGithubTarget(kind: GithubWatchKind, target: string) {
  const path =
    kind === 'repo'
      ? `/repos/${target}`
      : kind === 'org'
        ? `/orgs/${target}`
        : `/users/${target}`;
  const result = await githubGet(path);
  return result.status === 200;
}
