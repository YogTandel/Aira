import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as volume from '@/commands/music/commands/volume';
import { MAX_PLAYER_VOLUME, MIN_PLAYER_VOLUME } from '@/music/volume';

export const aliases = [...MUSIC_ALIASES.volume];

export const data = guildSlash('volume', 'Set playback volume').addIntegerOption((opt) =>
  opt
    .setName('amount')
    .setDescription(`Volume level (${MIN_PLAYER_VOLUME}-${MAX_PLAYER_VOLUME})`)
    .setRequired(true)
    .setMinValue(MIN_PLAYER_VOLUME)
    .setMaxValue(MAX_PLAYER_VOLUME),
);

export const execute = volume.execute;
export const executePrefix = volume.executePrefix;
