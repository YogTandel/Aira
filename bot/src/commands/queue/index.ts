import { guildSlash } from '@/commands/music/guildSlash';
import * as queue from '@/commands/music/commands/queue';

export const data = guildSlash('queue', 'Show the current queue');

export const execute = queue.execute;
export const executePrefix = queue.executePrefix;
