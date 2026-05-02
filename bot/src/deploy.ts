import fs from 'fs';
import path from 'path';
import 'dotenv/config';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { REST, Routes } from 'discord.js';

const commands: any[] = [];

function loadCommands() {
  const basePath = path.join(__dirname, 'commands');

  function readDir(dir: string) {
    const items = fs.readdirSync(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);

      // 📁 if folder → check for index.ts
      if (stat.isDirectory()) {
        const indexPath = path.join(fullPath, 'index.ts');

        // Check if index.ts exists in this folder
        if (fs.existsSync(indexPath)) {
          try {
            delete require.cache[require.resolve(indexPath)];
            const command = require(indexPath);

            if (!command?.data) {
              logger.warn(`⚠️ Skipping ${indexPath} (no data)`);
            } else {
              const json = command.data.toJSON();

              // 🔥 VALIDATION
              if (!json.name || !json.description) {
                logger.error(`❌ INVALID COMMAND → ${indexPath}`);
                logger.debug('Invalid command JSON', json);
              } else {
                commands.push(json);
                logger.info(`✅ Loaded: ${json.name}`);
              }
            }
          } catch (err) {
            logger.error(`Failed loading ${indexPath}`, err);
          }
        } else {
          // No index.ts in this folder → recurse into subdirectories
          readDir(fullPath);
        }
        continue;
      }

      // Skip all files (index.ts should only be loaded from folders)
      if (item !== 'index.ts') continue;
      logger.debug(`⏭️  Skipping ${fullPath}`);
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
