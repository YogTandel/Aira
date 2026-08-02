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

  return {
    event: eventName,
    payload: {
      ...apiEvent.payload,
      repository,
      sender,
    },
  };
}
