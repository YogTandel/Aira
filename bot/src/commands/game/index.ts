import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as help from '@/commands/game/commands/help';
import * as coinflip from '@/commands/game/commands/coinflip';
import * as roll from '@/commands/game/commands/roll';
import * as hangman from '@/commands/game/commands/hangman';
import * as rps from '@/commands/game/commands/rps';
import { buildGameHelpUI, gameV2 } from '@/commands/game/ui/HelpUI';

export const aliases = ['games'];

export const data = new SlashCommandBuilder()
  .setName('game')
  .setDescription('Play mini-games')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show games help'))
  .addSubcommand((sub) => sub.setName('coinflip').setDescription('Flip a coin'))
  .addSubcommand((sub) =>
    sub
      .setName('roll')
      .setDescription('Roll some dice')
      .addIntegerOption((opt) =>
        opt
          .setName('dice')
          .setDescription('Number of dice to roll')
          .setMinValue(1)
          .setMaxValue(10),
      )
      .addIntegerOption((opt) =>
        opt
          .setName('sides')
          .setDescription('Number of sides per die')
          .setMinValue(2)
          .setMaxValue(1000),
      ),
  )
  .addSubcommand((sub) =>
    sub.setName('hangman').setDescription('Create a community game of hangman'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('rps')
      .setDescription('Challenge someone to rock-paper-scissors')
      .addUserOption((opt) =>
        opt.setName('opponent').setDescription('Who to challenge').setRequired(true),
      ),
  );

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'help') return help.execute(interaction);
  if (sub === 'coinflip') return coinflip.execute(interaction);
  if (sub === 'roll') return roll.execute(interaction);
  if (sub === 'hangman') return hangman.execute(interaction);
  if (sub === 'rps') return rps.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();
  if (!sub || sub === 'help') return help.executePrefix(message);
  if (sub === 'coinflip' || sub === 'cf' || sub === 'flip') return coinflip.executePrefix(message);
  if (sub === 'roll' || sub === 'dice') return roll.executePrefix(message, args.slice(1));
  if (sub === 'hangman' || sub === 'hm') return hangman.executePrefix(message);
  if (sub === 'rps') return rps.executePrefix(message, args.slice(1));
  return message.reply(gameV2(buildGameHelpUI(message.client, message.guild)));
}
