import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as autoplay from '@/commands/music/commands/autoplay';

export const aliases = [...MUSIC_ALIASES.autoplay];

export const data = guildSlash('autoplay', 'Toggle autoplay when the queue ends');

export const execute = autoplay.execute;
export const executePrefix = autoplay.executePrefix;
