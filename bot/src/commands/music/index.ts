import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { MUSIC_CARD_MODES, MUSIC_THEMES } from '@/music/themes';
import * as theme from '@/commands/music/commands/theme';
import { buildSimpleReply } from '@/ui/SimpleUI';

const themeChoices = MUSIC_THEMES.map((value) => ({
  name: value.charAt(0).toUpperCase() + value.slice(1),
  value,
}));

const modeChoices = MUSIC_CARD_MODES.map((value) => ({
  name: value.charAt(0).toUpperCase() + value.slice(1),
  value,
}));

export const data = new SlashCommandBuilder()
  .setName('music')
  .setDescription('Music settings')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) =>
    sub
      .setName('theme')
      .setDescription('Set the server music card theme and light/dark mode')
      .addStringOption((opt) =>
        opt
          .setName('theme')
          .setDescription('Musicard theme (default: Melt)')
          .setRequired(false)
          .addChoices(...themeChoices),
      )
      .addStringOption((opt) =>
        opt
          .setName('mode')
          .setDescription('Card appearance — light or dark')
          .setRequired(false)
          .addChoices(...modeChoices),
      )
      .addBooleanOption((opt) =>
        opt
          .setName('preview')
          .setDescription('Preview only — does not save (anyone can use)')
          .setRequired(false),
      ),
  );

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'theme') return theme.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();

  if (sub === 'theme') {
    return theme.executePrefix(message, args.slice(1));
  }

  return message.reply(
    buildSimpleReply(
      'Use `music theme <melt|bloom|...> [light|dark] [preview]` to change or preview the now-playing card.',
      false,
    ),
  );
}
