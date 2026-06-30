import { guildSlash } from '@/commands/music/guildSlash';
import * as stop from '@/commands/music/commands/stop';

export const data = guildSlash('stop', 'Stop playback and clear the queue');

export const execute = stop.execute;
export const executePrefix = stop.executePrefix;
