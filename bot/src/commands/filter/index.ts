import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as filter from '@/commands/music/commands/filter';

const choices = [
  { name: 'No filter', value: 'none' },
  { name: 'Bassboost', value: 'bassboost' },
  { name: 'Nightcore', value: 'nightcore' },
  { name: 'Vaporwave', value: 'vaporwave' },
  { name: '8D Audio', value: '8d' },
  { name: 'Karaoke', value: 'karaoke' },
  { name: 'Slowmode', value: 'slowmode' },
];

export const aliases = [...MUSIC_ALIASES.filter];

export const data = guildSlash('filter', 'Set an audio effect on the current player').addStringOption(
  (opt) =>
    opt
      .setName('effect')
      .setDescription('Audio effect to apply')
      .setRequired(true)
      .addChoices(...choices),
);

export const execute = filter.execute;
export const executePrefix = filter.executePrefix;
