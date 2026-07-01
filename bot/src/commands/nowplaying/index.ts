import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as nowplaying from '@/commands/music/commands/nowplaying';

export const aliases = [...MUSIC_ALIASES.nowplaying];

export const data = guildSlash('nowplaying', 'Show the now playing card');

export const execute = nowplaying.execute;
export const executePrefix = nowplaying.executePrefix;
