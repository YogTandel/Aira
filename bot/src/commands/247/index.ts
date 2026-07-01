import { guildSlash } from '@/commands/music/guildSlash';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as stay247 from '@/commands/music/commands/stay247';

export const aliases = [...MUSIC_ALIASES['247']];

export const data = guildSlash('247', 'Toggle 24/7 mode — bot stays in VC when the queue ends').addBooleanOption(
  (opt) =>
    opt
      .setName('enabled')
      .setDescription('Turn 24/7 on or off (omit to toggle)')
      .setRequired(false),
);

export const execute = stay247.execute;
export const executePrefix = stay247.executePrefix;
