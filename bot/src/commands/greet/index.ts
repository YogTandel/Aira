import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { runGreetingSubcommand } from '@/commands/greet/execute';

export const aliases = ['welcome', 'welcomer', 'greet'];

export const data = new SlashCommandBuilder()
  .setName('greet')
  .setDescription('Welcome messages — setup, config, test, and manage join greetings')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand((sub) => sub.setName('setup').setDescription('Interactive welcome setup wizard'))
  .addSubcommand((sub) => sub.setName('config').setDescription('View current welcome settings'))
  .addSubcommand((sub) => sub.setName('test').setDescription('Preview the welcome message'))
  .addSubcommand((sub) =>
    sub
      .setName('enable')
      .setDescription('Enable welcome messages')
      .addBooleanOption((opt) =>
        opt.setName('enabled').setDescription('On or off').setRequired(true),
      ),
  )
  .addSubcommand((sub) => sub.setName('reset').setDescription('Reset welcome configuration'));

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  return runGreetingSubcommand(interaction, 'welcome', sub);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = (args[0] || 'config').toLowerCase();
  const rest = args.slice(1);
  return runGreetingSubcommand(message, 'welcome', sub, rest, true);
}
