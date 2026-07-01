import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as pause from '@/commands/music/commands/pause';

export const aliases = [...MUSIC_ALIASES.pause];

export const data = guildSlash('pause', 'Pause the current track');

export const execute = pause.execute;
export const executePrefix = pause.executePrefix;
