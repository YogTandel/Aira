import { SlashCommandBuilder, ContextMenuCommandBuilder } from 'discord.js';

export interface Command {
  data: SlashCommandBuilder | ContextMenuCommandBuilder | any;

  execute: (interaction: any) => Promise<any>;

  executePrefix?: (message: any, args: string[]) => Promise<any>;

  /** Message context menu (Apps → …) */
  contextMenu?: ContextMenuCommandBuilder | any;
  executeContextMenu?: (interaction: any) => Promise<any>;

  aliases?: string[];

  autocomplete?: (interaction: any) => Promise<any>;
}
