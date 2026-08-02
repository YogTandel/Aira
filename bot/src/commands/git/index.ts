import { SlashCommandBuilder } from 'discord.js';

import { isDev } from '@/commands/np/utils/isDev';
import type { GithubWatchKind } from '@/db/schema';
import { verifyGithubTarget } from '@/github/api';
import { GITHUB_EVENT_TYPES } from '@/github/config';
import {
  addGithubWatch,
  listGithubWatches,
  removeGithubWatch,
} from '@/github/db';
import { buildSimpleReply, buildPrefixErrorReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

/** Developer-only GitHub notify (ghook-style). Prefix only — no slash / no NP. */
export const skipSlashDeploy = true;
export const requirePrefix = true;

export const data = new SlashCommandBuilder()
  .setName('git')
  .setDescription('Developer: watch public GitHub repos/orgs/users for Discord alerts');

export const aliases = ['github', 'ghook'];

function helpText(prefix: string) {
  return [
    `${icons.github} **git** (devs only) — GitHub → Discord alerts`,
    `> \`${prefix}git watch <owner/repo>\` — watch a public repo in this channel`,
    `> \`${prefix}git watch org <name>\` — watch an org`,
    `> \`${prefix}git watch user <name>\` — watch a user`,
    `> \`${prefix}git watch <owner/repo> push,release\` — filter events`,
    `> \`${prefix}git unwatch <owner/repo>\` · \`unwatch org <name>\` · \`unwatch user <name>\``,
    `> \`${prefix}git list\` — watches in this server`,
    `> Events: \`${GITHUB_EVENT_TYPES.join(', ')}\``,
    `> Tip: set \`GITHUB_TOKEN\` for higher API rate limits.`,
  ].join('\n');
}

function parseEvents(raw?: string): string[] | null {
  if (!raw?.trim()) return null;
  const list = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const allowed = new Set<string>(GITHUB_EVENT_TYPES);
  const bad = list.filter((e) => !allowed.has(e));
  if (bad.length) throw new Error(`Unknown events: ${bad.join(', ')}`);
  return list.length ? list : null;
}

function parseTarget(
  args: string[],
): { kind: GithubWatchKind; target: string; eventsRaw?: string } | null {
  if (!args.length) return null;

  const head = args[0]!.toLowerCase();
  if (head === 'org' || head === 'user' || head === 'repo') {
    const target = args[1];
    if (!target) return null;
    return {
      kind: head === 'repo' ? 'repo' : head,
      target: target.replace(/^@/, ''),
      eventsRaw: args[2],
    };
  }

  // owner/repo or owner/repo:push,release
  const joined = args.join(' ');
  const colon = joined.indexOf(':');
  if (colon !== -1 && !joined.slice(0, colon).includes('/')) {
    // unlikely
  }

  let target = args[0]!;
  let eventsRaw = args[1];
  if (target.includes(':') && target.includes('/')) {
    const idx = target.indexOf(':');
    eventsRaw = target.slice(idx + 1);
    target = target.slice(0, idx);
  }

  if (!target.includes('/')) return null;
  return { kind: 'repo', target, eventsRaw };
}

export async function execute() {
  // Prefix-only command.
}

export async function executePrefix(message: any, args: string[]) {
  if (!isDev(message.author.id)) {
    return message.reply(buildPrefixErrorReply(message.author, `${icons.cross} Not allowed`));
  }

  const { getGuildPrefix } = await import('@/utils/getGuildPrefix');
  const { env } = await import('@/config/env');
  const prefix = message.guild?.id
    ? await getGuildPrefix(message.guild.id)
    : env.PREFIX;
  const sub = (args[0] || 'help').toLowerCase();

  if (sub === 'help' || sub === 'h') {
    return message.reply(buildSimpleReply(helpText(prefix), false));
  }

  if (sub === 'list') {
    const watches = await listGithubWatches(message.guild.id);
    if (!watches.length) {
      return message.reply(
        buildSimpleReply(`${icons.github} No GitHub watches in this server.`, false),
      );
    }
    const lines = watches.map(
      (w) =>
        `> \`${w.kind}:${w.target}\` → <#${w.channelId}>` +
        (w.events?.length ? ` · events: \`${w.events.join(',')}\`` : ''),
    );
    return message.reply(
      buildSimpleReply(
        `${icons.github} **GitHub watches** (${watches.length})\n${lines.join('\n')}`,
        false,
      ),
    );
  }

  if (sub === 'watch') {
    const parsed = parseTarget(args.slice(1));
    if (!parsed) {
      return message.reply(
        buildPrefixErrorReply(
          message.author,
          `${icons.cross} Usage: \`git watch <owner/repo>\` · \`git watch org <name>\` · \`git watch user <name>\``,
        ),
      );
    }

    let events: string[] | null;
    try {
      events = parseEvents(parsed.eventsRaw);
    } catch (err) {
      return message.reply(
        buildPrefixErrorReply(message.author, `${icons.cross} ${(err as Error).message}`),
      );
    }

    const target =
      parsed.kind === 'repo' ? parsed.target.toLowerCase() : parsed.target.toLowerCase();

    if (parsed.kind === 'repo' && !/^[\w.-]+\/[\w.-]+$/.test(target)) {
      return message.reply(
        buildPrefixErrorReply(message.author, `${icons.cross} Invalid repo. Use \`owner/name\`.`),
      );
    }

    const ok = await verifyGithubTarget(parsed.kind, target);
    if (!ok) {
      return message.reply(
        buildPrefixErrorReply(
          message.author,
          `${icons.cross} Could not find GitHub ${parsed.kind} \`${target}\` (public? rate limited?).`,
        ),
      );
    }

    const result = await addGithubWatch({
      guildId: message.guild.id,
      channelId: message.channel.id,
      kind: parsed.kind,
      target,
      events,
      createdBy: message.author.id,
    });

    if (!result.ok) {
      return message.reply(
        buildSimpleReply(
          `${icons.warn} Already watching \`${parsed.kind}:${target}\` in <#${result.watch.channelId}>.`,
          false,
        ),
      );
    }

    return message.reply(
      buildSimpleReply(
        `${icons.github} ${icons.tick} Watching **${parsed.kind}:${target}** in <#${message.channel.id}>` +
          (events?.length ? ` (events: \`${events.join(',')}\`)` : '') +
          `\n> Existing activity is seeded (no backlog spam). New events will post here.`,
        false,
      ),
    );
  }

  if (sub === 'unwatch' || sub === 'remove') {
    const parsed = parseTarget(args.slice(1));
    if (!parsed) {
      return message.reply(
        buildPrefixErrorReply(
          message.author,
          `${icons.cross} Usage: \`git unwatch <owner/repo>\` · \`git unwatch org <name>\``,
        ),
      );
    }

    const result = await removeGithubWatch(
      message.guild.id,
      parsed.kind,
      parsed.target,
      message.channel.id,
    );

    if (!result.ok) {
      // Try without channel filter (remove all for this target in guild)
      const any = await removeGithubWatch(message.guild.id, parsed.kind, parsed.target);
      if (!any.ok) {
        return message.reply(
          buildSimpleReply(`${icons.cross} No watch found for \`${parsed.kind}:${parsed.target}\`.`, false),
        );
      }
      return message.reply(
        buildSimpleReply(
          `${icons.tick} Removed **${any.removed}** watch(es) for \`${parsed.kind}:${parsed.target}\`.`,
          false,
        ),
      );
    }

    return message.reply(
      buildSimpleReply(
        `${icons.tick} Stopped watching \`${parsed.kind}:${parsed.target}\` in this channel.`,
        false,
      ),
    );
  }

  return message.reply(buildSimpleReply(helpText(prefix), false));
}
