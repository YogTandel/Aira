import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as play from '@/commands/music/commands/play';

export const aliases = [...MUSIC_ALIASES.play];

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
