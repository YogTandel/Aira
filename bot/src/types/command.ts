import { SlashCommandBuilder } from 'discord.js';

export interface Command {
  data: SlashCommandBuilder;

  execute: (interaction: any) => Promise<any>;

  executePrefix?: (message: any, args: string[]) => Promise<any>;

  autocomplete?: (interaction: any) => Promise<any>;
}
