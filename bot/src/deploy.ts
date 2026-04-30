import fs from 'fs';
import path from 'path';
import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { env } from '@/config/env';
import { logger } from './utils/logger';

const commands: any[] = [];

function loadCommands() {
  const basePath = path.join(__dirname, 'commands');

  function readDir(dir: string) {
    const items = fs.readdirSync(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);

      // 📁 if folder → go deeper
      if (stat.isDirectory()) {
        readDir(fullPath);
        continue;
      }

      // 📄 only load index.ts
      if (item !== 'index.ts') continue;

      try {
        delete require.cache[require.resolve(fullPath)];

        const command = require(fullPath);

        if (!command?.data) {
          logger.warn(`⚠️ Skipping ${fullPath} (no data)`);
          continue;
        }

        const json = command.data.toJSON();

        // 🔥 VALIDATION
        if (!json.name || !json.description) {
          logger.error(`❌ INVALID COMMAND → ${fullPath}`);
          logger.debug('Invalid command JSON', json);
          continue;
        }

        commands.push(json);
        logger.info(`✅ Loaded: ${json.name}`);
      } catch (err) {
        logger.error(`Failed loading ${fullPath}`, err);
      }
    }
  }

  readDir(basePath);
}

async function deploy() {
  try {
    logger.info('🚀 Starting command deployment...');

    loadCommands();

    const rest = new REST({ version: '10' }).setToken(env.TOKEN);

    await rest.put(Routes.applicationCommands(env.CLIENT_ID), {
      body: commands,
    });

    logger.info(`✅ Reloaded ${commands.length} commands`);
  } catch (err) {
    logger.error('❌ Reload failed:', err);
  }
}

deploy();
