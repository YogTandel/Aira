import fs from 'fs';
import path from 'path';
import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { env } from '@/config/env';

const commands: any[] = [];

function loadCommands() {
  const basePath = path.join(__dirname, 'commands');
  const folders = fs.readdirSync(basePath);

  for (const folder of folders) {
    const filePath = path.join(basePath, folder, 'index.ts');

    if (!fs.existsSync(filePath)) continue;

    try {
      delete require.cache[require.resolve(filePath)];

      const command = require(filePath);

      if (!command?.data) {
        console.warn(`⚠️ Skipping ${folder} (no data)`);
        continue;
      }

      const json = command.data.toJSON();

      // 🔥 DEBUG VALIDATION
      if (!json.name || !json.description) {
        console.error(`❌ INVALID COMMAND → ${folder}`);
        console.dir(json, { depth: null });
        continue;
      }

      commands.push(json);
      console.log(`✅ Loaded: ${json.name}`);
    } catch (err) {
      console.error(`❌ Failed loading ${folder}`, err);
    }
  }
}

async function deploy() {
  try {
    console.log('🚀 Starting command deployment...');

    loadCommands();

    const rest = new REST({ version: '10' }).setToken(env.TOKEN);

    await rest.put(Routes.applicationCommands(env.CLIENT_ID), {
      body: commands,
    });

    console.log(`✅ Reloaded ${commands.length} commands`);
  } catch (err) {
    console.error('❌ Reload failed:', err);
  }
}

deploy();
