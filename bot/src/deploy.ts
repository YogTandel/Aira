import fs from 'fs';
import path from 'path';
import 'dotenv/config';
import { env } from '@/config/env';
import { formatDiscordApiError } from '@/utils/formatError';
import { logger } from '@/utils/logger';
import { REST, Routes } from 'discord.js';
import { data as workerInfoData } from '@/commands/worker/info';

const commands: any[] = [];

function loadCommands() {
  const basePath = path.join(__dirname, 'commands');

  function readDir(dir: string) {
    const items = fs.readdirSync(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        const indexPath = path.join(fullPath, 'index.ts');

        if (fs.existsSync(indexPath)) {
          try {
            delete require.cache[require.resolve(indexPath)];
            const command = require(indexPath);

            if (!command?.data) {
              logger.warn(`⚠️ Skipping ${indexPath} (no data)`);
            } else if (command.skipSlashDeploy) {
              logger.info(`⏭️  Prefix-only (skipping slash deploy): ${command.data.name}`);
            } else {
              const json = command.data.toJSON();
              const isContextMenu = json.type === 2 || json.type === 3;

              if (!json.name || (!isContextMenu && !json.description)) {
                logger.error(`❌ INVALID COMMAND → ${indexPath}`);
                logger.debug('Invalid command JSON', json);
              } else {
                commands.push(json);
                logger.info(`✅ Loaded: ${json.name}`);
              }

              if (command.contextMenu?.toJSON) {
                const ctxJson = command.contextMenu.toJSON();
                commands.push(ctxJson);
                logger.info(`✅ Loaded context menu: ${ctxJson.name}`);
              }
            }
          } catch (err) {
            logger.error(`Failed loading ${indexPath}`, err);
          }
        } else {
          readDir(fullPath);
        }
        continue;
      }

      if (item !== 'index.ts') continue;
      logger.debug(`⏭️  Skipping ${fullPath}`);
    }
  }

  readDir(basePath);
}

async function deployWorkerCommands() {
  logger.info('🚀 Deploying worker slash command (/info)...');
  logger.info(`📋 Application ID: ${env.CLIENT_ID}`);

  const rest = new REST({ version: '10' }).setToken(env.TOKEN);

  await rest.put(Routes.applicationCommands(env.CLIENT_ID), {
    body: [workerInfoData.toJSON()],
  });

  logger.info('✅ Worker /info command deployed');
}

async function deploy() {
  try {
    if (env.SKIP_COMMAND_DEPLOY) {
      await deployWorkerCommands();
      return;
    }

    logger.info('🚀 Starting command deployment...');
    logger.info(`📋 Application ID: ${env.CLIENT_ID}`);

    loadCommands();

    const rest = new REST({ version: '10' }).setToken(env.TOKEN);

    await rest.put(Routes.applicationCommands(env.CLIENT_ID), {
      body: commands,
    });

    logger.info(`✅ Reloaded ${commands.length} commands`);
  } catch (err) {
    const detail = formatDiscordApiError(err);
    logger.error(
      `❌ Command deploy failed: ${detail.message}${detail.code ? ` (code ${detail.code})` : ''}`,
      detail,
    );
  }
}

deploy();
