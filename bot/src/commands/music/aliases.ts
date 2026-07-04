/** Prefix aliases for music commands (slash names unchanged). */
export const MUSIC_ALIASES = {
  play: ['p'],
  pause: ['pa'],
  resume: ['r', 'res'],
  skip: ['s', 'sk'],
  stop: ['sp'],
  queue: ['qu'],
  clearqueue: ['cq', 'clearq'],
  nowplaying: ['now', 'playing'],
  volume: ['vol', 'v'],
  loop: ['lp'],
  autoplay: ['ap'],
  join: ['j'],
  leave: ['lv', 'dc'],
  filter: ['fl'],
  '247': ['stay247', 'stay'],
  music: ['mus'],
  playlist: ['pl'],
} as const;

export type MusicCommandName = keyof typeof MUSIC_ALIASES;

export function formatMusicAliases(command: MusicCommandName) {
  const list = MUSIC_ALIASES[command];
  if (!list.length) return '';
  return list.map((a) => `\`${a}\``).join(', ');
}

export function buildMusicAliasHelpLines(prefix: string) {
  const entries = Object.entries(MUSIC_ALIASES) as [MusicCommandName, readonly string[]][];

  return entries
    .filter(([, aliases]) => aliases.length > 0)
    .map(([command, aliases]) => {
      const aliasText = aliases.map((a) => `\`${prefix}${a}\``).join(', ');
      return `> \`${command}\` → ${aliasText}`;
    });
}
