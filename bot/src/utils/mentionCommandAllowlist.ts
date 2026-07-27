import { MUSIC_ALIASES } from '@/commands/music/aliases';

/**
 * Commands that can be run via bot mention, e.g. `@Aira play …` / `@Aira p …`.
 * Music fleet + a few everyday utilities — not the full bot catalog.
 */
const EXTRA_MENTION_COMMANDS = ['spotify', 'lyrics', 'lastfm', 'afk', 'help'] as const;

function buildAllowlist(): ReadonlySet<string> {
  const names = new Set<string>();

  for (const [command, aliases] of Object.entries(MUSIC_ALIASES)) {
    names.add(command);
    for (const alias of aliases) names.add(alias);
  }

  for (const name of EXTRA_MENTION_COMMANDS) {
    names.add(name);
  }

  // Common aliases for extras (resolved via command.aliases at runtime too,
  // but mention gate checks the typed token before lookup).
  names.add('spfy');
  names.add('fm');

  return names;
}

export const MENTION_COMMAND_ALLOWLIST = buildAllowlist();

export function isMentionAllowedCommand(name: string): boolean {
  return MENTION_COMMAND_ALLOWLIST.has(name.toLowerCase());
}

/** Canonical command names that share the 3s message-command cooldown. */
export function isCooldownTrackedCommand(commandName: string): boolean {
  const name = commandName.toLowerCase();
  if (name in MUSIC_ALIASES) return true;
  return (EXTRA_MENTION_COMMANDS as readonly string[]).includes(name);
}
