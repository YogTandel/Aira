import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { runGreetingSubcommand } from '@/commands/greet/execute';

export const aliases = ['goodbye', 'leave', 'farewell'];

export const data = new SlashCommandBuilder()
  .setName('farewell')
  .setDescription('Farewell messages — setup and manage leave messages')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand((sub) => sub.setName('setup').setDescription('Interactive farewell setup wizard'))
  .addSubcommand((sub) => sub.setName('config').setDescription('View current farewell settings'))
  .addSubcommand((sub) => sub.setName('test').setDescription('Preview the farewell message'))
  .addSubcommand((sub) =>
    sub
      .setName('enable')
      .setDescription('Enable farewell messages')
      .addBooleanOption((opt) =>
        opt.setName('enabled').setDescription('On or off').setRequired(true),
      ),
  )
  .addSubcommand((sub) => sub.setName('reset').setDescription('Reset farewell configuration'));

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  return runGreetingSubcommand(interaction, 'farewell', sub);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = (args[0] || 'config').toLowerCase();
  const rest = args.slice(1);
  return runGreetingSubcommand(message, 'farewell', sub, rest, true);
}
