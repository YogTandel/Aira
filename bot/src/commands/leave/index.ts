import { guildSlash } from '@/commands/music/guildSlash';
import * as leave from '@/commands/music/commands/leave';

export const data = guildSlash('leave', 'Leave the voice channel');

export const execute = leave.execute;
export const executePrefix = leave.executePrefix;
