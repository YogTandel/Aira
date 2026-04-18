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

      if (item !== 'index.ts') continue;

      try {
        delete require.cache[require.resolve(fullPath)];

        const command = require(fullPath) as Command;

        if (!command?.data) {
          logger.warn(`Skipped: ${fullPath}`);
          continue;
        }

        const name = command.data.name;

        commands.set(name, command);

        logger.log('success', `Loaded command: ${name}`);
      } catch (err) {
        logger.error(`Failed loading ${fullPath}`);
      }
    }
  }

  readDir(basePath);

  return commands;
}
