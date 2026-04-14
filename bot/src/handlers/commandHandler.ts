import fs from 'fs';
import path from 'path';
import { Collection } from 'discord.js';
import { logger } from '@/utils/logger';

export function loadCommands() {
  const commands = new Collection<string, any>();

  const basePath = path.join(__dirname, '../commands');
  const folders = fs.readdirSync(basePath);

  for (const folder of folders) {
    const filePath = path.join(basePath, folder, 'index.ts');

    try {
      const command = require(filePath);
      commands.set(command.data.name, command);
      logger.log('success', `Loaded command: ${command.data.name}`);
    } catch {
      logger.warn(`Skipped: ${folder}`);
    }
  }

  return commands;
}
