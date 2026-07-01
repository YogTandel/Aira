import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as skip from '@/commands/music/commands/skip';

export const aliases = [...MUSIC_ALIASES.skip];

export const data = guildSlash('skip', 'Skip the current track');

export const execute = skip.execute;
export const executePrefix = skip.executePrefix;
