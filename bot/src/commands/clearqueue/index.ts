import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as clearqueue from '@/commands/music/commands/clearqueue';

export const aliases = [...MUSIC_ALIASES.clearqueue];

export const data = guildSlash('clearqueue', 'Clear upcoming tracks from the queue');

export const execute = clearqueue.execute;
export const executePrefix = clearqueue.executePrefix;
