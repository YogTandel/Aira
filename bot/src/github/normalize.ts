import type { GithubApiEvent, GithubRepoDetails } from '@/github/api';
import type { GithubEventName } from '@/github/config';

const TYPE_MAP: Record<string, GithubEventName> = {
  PushEvent: 'push',
  CreateEvent: 'create',
  DeleteEvent: 'delete',
  WatchEvent: 'watch',
  ForkEvent: 'fork',
  PullRequestEvent: 'pull_request',
  IssuesEvent: 'issues',
  IssueCommentEvent: 'issue_comment',
  ReleaseEvent: 'release',
  WorkflowRunEvent: 'workflow_run',
};

export type NormalizedGithubEvent = {
  event: GithubEventName;
  payload: Record<string, any>;
};

export function normalizeGithubEvent(
  apiEvent: GithubApiEvent,
  repoCache: Record<string, GithubRepoDetails> = {},
): NormalizedGithubEvent | null {
  const eventName = TYPE_MAP[apiEvent.type];
  if (!eventName) return null;

  const fullName = apiEvent.repo?.name || '';
  const [owner, name] = fullName.split('/');
  const htmlUrl = `https://github.com/${fullName}`;
  const cached = repoCache[fullName] || {};

  const repository = {
    full_name: fullName,
    name,
    owner: { login: owner },
    html_url: htmlUrl,
    private: Boolean(cached.private),
    description: cached.description || null,
    stargazers_count: cached.stargazers_count,
    forks_count: cached.forks_count,
    language: cached.language || null,
  };

  const sender = {
    login: apiEvent.actor.login,
    avatar_url: apiEvent.actor.avatar_url,
    html_url: `https://github.com/${apiEvent.actor.login}`,
  };

  const raw = { ...(apiEvent.payload || {}) };

  // Events API PushEvent uses `sha` (not webhook `id`) and may omit commits.
  if (eventName === 'push') {
    const commits = Array.isArray(raw.commits)
      ? raw.commits.map((c: any) => ({
          ...c,
          id: c.id || c.sha,
          url:
            c.url ||
            (c.sha || c.id
              ? `https://github.com/${fullName}/commit/${c.sha || c.id}`
              : undefined),
        }))
      : [];

    if (!commits.length && (raw.head || raw.size)) {
      const head = String(raw.head || '');
      if (head) {
        commits.push({
          id: head,
          sha: head,
          message: 'New commit',
          url: `https://github.com/${fullName}/commit/${head}`,
        });
      }
    }

    raw.commits = commits;
    if (!raw.pusher) {
      raw.pusher = { name: sender.login, login: sender.login };
    }
    if (!raw.compare && raw.before && raw.head) {
      raw.compare = `https://github.com/${fullName}/compare/${raw.before}...${raw.head}`;
    } else if (!raw.compare && raw.head) {
      raw.compare = `https://github.com/${fullName}/commit/${raw.head}`;
    }
  }

  return {
    event: eventName,
    payload: {
      ...raw,
      repository,
      sender,
    },
  };
}
