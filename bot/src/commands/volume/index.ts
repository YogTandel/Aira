import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as volume from '@/commands/music/commands/volume';

export const aliases = [...MUSIC_ALIASES.volume];

export const data = guildSlash('volume', 'Set playback volume').addIntegerOption((opt) =>
  opt
    .setName('amount')
    .setDescription('Volume level (0-100)')
    .setRequired(true)
    .setMinValue(0)
    .setMaxValue(100),
);

export const execute = volume.execute;
export const executePrefix = volume.executePrefix;
