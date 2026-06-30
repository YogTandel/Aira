import { guildSlash } from '@/commands/music/guildSlash';
import * as nowplaying from '@/commands/music/commands/nowplaying';

export const data = guildSlash('nowplaying', 'Show the now playing card');

export const execute = nowplaying.execute;
export const executePrefix = nowplaying.executePrefix;
