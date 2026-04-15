import fs from 'fs';
import 'dotenv/config';
import path from 'path';
import { env } from '@/config/env';
import { REST, Routes } from 'discord.js';

const commands: any[] = [];

const basePath = path.join(__dirname, 'commands');
const folders = fs.readdirSync(basePath);

for (const folder of folders) {
  const command = require(path.join(basePath, folder, 'index.ts'));
  commands.push(command.data.toJSON());
}

const rest = new REST({ version: '10' }).setToken(env.TOKEN);

(async () => {
  console.log('🔄 Refreshing commands...');

  // this overwrites ALL commands → removes old + adds new
  await rest.put(Routes.applicationCommands(env.CLIENT_ID), { body: commands });

  console.log('✅ Commands refreshed');
})();
