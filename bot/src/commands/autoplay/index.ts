import { guildSlash } from '@/commands/music/guildSlash';
import * as autoplay from '@/commands/music/commands/autoplay';

export const data = guildSlash('autoplay', 'Toggle autoplay when the queue ends');

export const execute = autoplay.execute;
export const executePrefix = autoplay.executePrefix;
