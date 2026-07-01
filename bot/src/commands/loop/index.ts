import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as loop from '@/commands/music/commands/loop';

export const aliases = [...MUSIC_ALIASES.loop];

export const data = guildSlash('loop', 'Set loop mode').addStringOption((opt) =>
  opt
    .setName('mode')
    .setDescription('Loop mode')
    .setRequired(true)
    .addChoices(
      { name: 'Off', value: 'none' },
      { name: 'Track', value: 'track' },
      { name: 'Queue', value: 'queue' },
    ),
);

export const execute = loop.execute;
export const executePrefix = loop.executePrefix;
