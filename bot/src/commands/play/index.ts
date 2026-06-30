import { guildSlash } from '@/commands/music/guildSlash';
import * as play from '@/commands/music/commands/play';

export const data = guildSlash('play', 'Play a song or playlist').addStringOption((opt) =>
  opt
    .setName('query')
    .setDescription('Song name, URL, or search query')
    .setRequired(true)
    .setAutocomplete(true),
);

export const execute = play.execute;
export const executePrefix = play.executePrefix;
export const autocomplete = play.autocomplete;
