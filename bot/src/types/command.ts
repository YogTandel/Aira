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

  /** Keep the command prefix-only (e.g. dev tools) and skip pushing it to Discord's global slash deploy. */
  skipSlashDeploy?: boolean;

  /** Reject no-prefix / mention invocations — must use the guild prefix (e.g. `.git`). */
  requirePrefix?: boolean;
}
