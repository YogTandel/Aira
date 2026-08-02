import { EmbedBuilder } from 'discord.js';

import type { GithubEventName } from '@/github/config';

/** Custom Discord emoji CDN asset for embed footers (<:Github:…>). */
const GITHUB_EMOJI_ICON =
  'https://cdn.discordapp.com/emojis/1530211524378099763.png';

type EmbedField = { name: string; value: string; inline?: boolean };

function authorFields(sender: any) {
  if (!sender?.login) return {};
  return {
    name: sender.login,
    url: sender.html_url || `https://github.com/${sender.login}`,
    iconURL: sender.avatar_url || `https://github.com/${sender.login}.png`,
  };
}

function build(spec: {
  author?: ReturnType<typeof authorFields>;
  title?: string;
  description?: string;
  url?: string;
  color: number;
  fields?: EmbedField[];
}) {
  const embed = new EmbedBuilder().setColor(spec.color).setTimestamp(new Date());
  if (spec.author?.name) embed.setAuthor(spec.author as any);
  if (spec.title) embed.setTitle(spec.title.slice(0, 256));
  if (spec.description) embed.setDescription(spec.description.slice(0, 4096));
  if (spec.url) embed.setURL(spec.url);
  if (spec.fields?.length) embed.addFields(spec.fields.slice(0, 25));
  embed.setFooter({ text: 'GitHub · Aira', iconURL: GITHUB_EMOJI_ICON });
  return embed;
}

/** Build a Discord embed for a normalized GitHub event (ghook-inspired). */
export function buildGithubEventEmbed(
  event: GithubEventName,
  payload: Record<string, any>,
): EmbedBuilder | null {
  const { repository, sender } = payload;
  if (!repository?.full_name) return null;

  switch (event) {
    case 'push': {
      const commits = Array.isArray(payload.commits) ? payload.commits : [];
      const ref = String(payload.ref || 'refs/heads/main');
      const isTag = ref.startsWith('refs/tags/');
      const branch = ref.replace('refs/heads/', '').replace('refs/tags/', '') || 'main';
      const count = commits.length || Number(payload.distinct_size || payload.size || 1);
      const display = commits.slice(0, 5);
      const remaining = Math.max(0, count - display.length);
      let list = display
        .map((c: any) => {
          const sha = String(c.id || c.sha || '').slice(0, 7) || '???????';
          const url =
            c.url ||
            (c.id || c.sha
              ? `https://github.com/${repository.full_name}/commit/${c.id || c.sha}`
              : repository.html_url);
          const msg = String(c.message || 'commit').split('\n')[0];
          return `[\`${sha}\`](${url}) ${msg}`;
        })
        .join('\n');
      if (!list) {
        list = payload.head
          ? `[\`${String(payload.head).slice(0, 7)}\`](https://github.com/${repository.full_name}/commit/${payload.head}) New commit`
          : `New push to \`${branch}\``;
      }
      if (remaining > 0) list += `\n*…and ${remaining} more*`;
      const pusher = payload.pusher || sender;
      return build({
        author: authorFields({
          login: pusher?.name || pusher?.login || sender?.login,
          html_url: `https://github.com/${pusher?.name || pusher?.login || sender?.login}`,
          avatar_url: sender?.avatar_url,
        }),
        title: isTag
          ? `Pushed ${count} commit${count === 1 ? '' : 's'} to tag \`${branch}\``
          : `Pushed ${count} commit${count === 1 ? '' : 's'} to \`${branch}\``,
        description: list,
        url:
          payload.compare ||
          (payload.head
            ? `https://github.com/${repository.full_name}/commit/${payload.head}`
            : repository.html_url),
        color: 0x238636,
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
          { name: isTag ? 'Tag' : 'Branch', value: `\`${branch}\``, inline: true },
        ],
      });
    }

    case 'release': {
      const action = payload.action;
      if (!['published', 'released', 'prereleased'].includes(action)) return null;
      const release = payload.release;
      if (!release) return null;
      const isPre = Boolean(release.prerelease);
      const body = String(release.body || '').slice(0, 400);
      return build({
        author: authorFields(sender),
        title: release.name || release.tag_name,
        description: `${body}${body ? '\n\n' : ''}[See release](${release.html_url})`,
        url: release.html_url,
        color: isPre ? 0xe3b341 : 0x238636,
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
          { name: 'Tag', value: `\`${release.tag_name}\``, inline: true },
          { name: 'Type', value: isPre ? 'Pre-release' : 'Release', inline: true },
        ],
      });
    }

    case 'watch': {
      if (payload.action !== 'started') return null;
      return build({
        author: authorFields(sender),
        title: `⭐ ${repository.full_name}`,
        description: repository.description || undefined,
        url: repository.html_url,
        color: 0xe3b341,
        fields: [
          {
            name: 'Stars',
            value: String(repository.stargazers_count ?? '?'),
            inline: true,
          },
          { name: 'Forks', value: String(repository.forks_count ?? '?'), inline: true },
          { name: 'Language', value: repository.language || 'n/a', inline: true },
        ],
      });
    }

    case 'fork': {
      const forkee = payload.forkee;
      return build({
        author: authorFields(sender),
        title: `Forked ${repository.full_name}`,
        description: forkee?.full_name
          ? `→ [${forkee.full_name}](${forkee.html_url || `https://github.com/${forkee.full_name}`})`
          : undefined,
        url: repository.html_url,
        color: 0xa371f7,
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
        ],
      });
    }

    case 'pull_request': {
      const action = payload.action;
      if (!['opened', 'closed', 'reopened'].includes(action)) return null;
      const pr = payload.pull_request;
      if (!pr) return null;
      const state = pr.merged ? 'merged' : action;
      const colors: Record<string, number> = {
        opened: 0x238636,
        closed: 0xf85149,
        merged: 0xa371f7,
        reopened: 0x58a6ff,
      };
      const body = String(pr.body || '').slice(0, 300);
      return build({
        author: authorFields(sender),
        title: `PR #${pr.number}: ${pr.title}`,
        description: `${body}${body ? '\n\n' : ''}[View PR](${pr.html_url})`,
        url: pr.html_url,
        color: colors[state] ?? 0x58a6ff,
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
          { name: 'Status', value: state, inline: true },
          {
            name: 'Branch',
            value: `\`${pr.head?.ref}\` → \`${pr.base?.ref}\``,
            inline: false,
          },
        ],
      });
    }

    case 'issues': {
      const action = payload.action;
      const colors: Record<string, number> = {
        opened: 0x238636,
        closed: 0xf85149,
        reopened: 0xd29922,
      };
      if (!colors[action]) return null;
      const issue = payload.issue;
      if (!issue) return null;
      const body = String(issue.body || '').slice(0, 300);
      return build({
        author: authorFields(sender),
        title: `Issue #${issue.number}: ${issue.title}`,
        description: `${body}${body ? '\n\n' : ''}[View issue](${issue.html_url})`,
        url: issue.html_url,
        color: colors[action],
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
          { name: 'Status', value: action, inline: true },
        ],
      });
    }

    case 'issue_comment': {
      if (payload.action !== 'created') return null;
      const issue = payload.issue;
      const comment = payload.comment;
      if (!issue || !comment) return null;
      return build({
        author: authorFields(sender),
        title: `Comment on #${issue.number}: ${issue.title}`,
        description: String(comment.body || '').slice(0, 400),
        url: comment.html_url || issue.html_url,
        color: 0x58a6ff,
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
        ],
      });
    }

    case 'create': {
      const refType = payload.ref_type;
      const ref = payload.ref;
      if (!refType || !ref) return null;
      return build({
        author: authorFields(sender),
        title: `Created ${refType} \`${ref}\``,
        url: `${repository.html_url}/tree/${ref}`,
        color: 0x1f6feb,
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
          { name: 'Type', value: refType, inline: true },
        ],
      });
    }

    case 'delete': {
      const refType = payload.ref_type;
      const ref = payload.ref;
      if (!refType || !ref) return null;
      return build({
        author: authorFields(sender),
        title: `Deleted ${refType} \`${ref}\``,
        url: repository.html_url,
        color: 0xf85149,
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
        ],
      });
    }

    case 'workflow_run': {
      if (payload.action !== 'completed') return null;
      const run = payload.workflow_run;
      if (!run) return null;
      const conclusions: Record<string, number> = {
        success: 0x238636,
        failure: 0xf85149,
        cancelled: 0x6e7681,
        timed_out: 0xf85149,
        action_required: 0xd29922,
      };
      const color = conclusions[run.conclusion];
      if (color === undefined) return null;
      const shortSha = run.head_sha ? String(run.head_sha).slice(0, 7) : '';
      const parts = [
        run.head_branch ? `branch \`${run.head_branch}\`` : '',
        shortSha
          ? `[\`${shortSha}\`](${repository.html_url}/commit/${run.head_sha})`
          : '',
      ].filter(Boolean);
      return build({
        author: authorFields(sender),
        title: `${run.name}: ${run.conclusion}`,
        description: parts.join(' • ') || undefined,
        url: run.html_url,
        color,
        fields: [
          {
            name: 'Repository',
            value: `[${repository.full_name}](${repository.html_url})`,
            inline: true,
          },
          { name: 'Workflow', value: run.name, inline: true },
        ],
      });
    }

    default:
      return null;
  }
}
