import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as leave from '@/commands/music/commands/leave';

export const aliases = [...MUSIC_ALIASES.leave];

export const data = guildSlash('leave', 'Leave the voice channel');

export const execute = leave.execute;
export const executePrefix = leave.executePrefix;
