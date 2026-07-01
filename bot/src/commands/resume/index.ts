import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as resume from '@/commands/music/commands/resume';

export const aliases = [...MUSIC_ALIASES.resume];

export const data = guildSlash('resume', 'Resume playback');

export const execute = resume.execute;
export const executePrefix = resume.executePrefix;
