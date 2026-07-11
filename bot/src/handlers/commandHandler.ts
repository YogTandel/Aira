import fs from 'fs';
import path from 'path';
import { Collection } from 'discord.js';
import { logger } from '@/utils/logger';
import { Command } from '@/types/command';

export function loadCommands(): Collection<string, Command> {
  const commands = new Collection<string, Command>();

  const basePath = path.join(__dirname, '..', 'commands');

  function readDir(dir: string) {
    const items = fs.readdirSync(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        readDir(fullPath);
        continue;
      }

      if (!['index.ts', 'index.js'].includes(item)) continue;

      try {
        delete require.cache[require.resolve(fullPath)];

        const imported = require(fullPath);
        const command: Command = imported.default || imported;

        if (!command?.data?.name) {
          logger.warn(`Skipped invalid command: ${fullPath}`);
          continue;
        }

        commands.set(command.data.name, command);
        logger.success(`Loaded command: ${command.data.name}`);

        if (command.contextMenu?.name && command.executeContextMenu) {
          commands.set(command.contextMenu.name, {
            ...command,
            data: command.contextMenu,
            execute: command.executeContextMenu,
          });
          logger.success(`Loaded context menu: ${command.contextMenu.name}`);
        }
      } catch (err) {
        logger.error(`Failed loading ${fullPath}`, err);
      }
    }
  }

  readDir(basePath);

  return commands;
}
