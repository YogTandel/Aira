import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as queue from '@/commands/music/commands/queue';

export const aliases = [...MUSIC_ALIASES.queue];

export const data = guildSlash('queue', 'Show the current queue');

export const execute = queue.execute;
export const executePrefix = queue.executePrefix;
