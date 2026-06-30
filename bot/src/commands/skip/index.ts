import { guildSlash } from '@/commands/music/guildSlash';
import * as skip from '@/commands/music/commands/skip';

export const data = guildSlash('skip', 'Skip the current track');

export const execute = skip.execute;
export const executePrefix = skip.executePrefix;
