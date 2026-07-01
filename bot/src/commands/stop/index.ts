import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as stop from '@/commands/music/commands/stop';

export const aliases = [...MUSIC_ALIASES.stop];

export const data = guildSlash('stop', 'Stop playback and clear the queue');

export const execute = stop.execute;
export const executePrefix = stop.executePrefix;
