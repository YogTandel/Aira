import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as join from '@/commands/music/commands/join';

export const aliases = [...MUSIC_ALIASES.join];

export const data = guildSlash('join', 'Join your voice channel');

export const execute = join.execute;
export const executePrefix = join.executePrefix;
