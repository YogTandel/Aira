export const githubNotifyConfig = {
  token: process.env.GITHUB_TOKEN?.trim() || '',
  pollMs: Number(process.env.GITHUB_POLL_MS) || 60_000,
  enabled: process.env.GITHUB_NOTIFY_ENABLED !== 'false',
  userAgent: 'Aira-GitHub-Notify',
} as const;

export const GITHUB_EVENT_TYPES = [
  'push',
  'create',
  'delete',
  'watch',
  'fork',
  'pull_request',
  'issues',
  'issue_comment',
  'release',
  'workflow_run',
] as const;

export type GithubEventName = (typeof GITHUB_EVENT_TYPES)[number];
