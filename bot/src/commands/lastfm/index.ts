import { SlashCommandBuilder } from 'discord.js';

import * as help from '@/commands/lastfm/commands/help';
import * as login from '@/commands/lastfm/commands/login';
import * as unlink from '@/commands/lastfm/commands/unlink';
import * as me from '@/commands/lastfm/commands/me';
import * as config from '@/commands/lastfm/commands/config';

// Merged into `/music lastfm ...` — keep prefix access (`lastfm`/`fm`), skip its own slash slot.
export const skipSlashDeploy = true;

export const aliases = ['fm'];

export const data = new SlashCommandBuilder()
  .setName('lastfm')
  .setDescription('Connect Last.fm and scrobble the tracks you listen to')
  .addSubcommand((sub) => sub.setName('help').setDescription('Show Last.fm command help'))
  .addSubcommand((sub) => sub.setName('login').setDescription('Connect your Last.fm account'))
  .addSubcommand((sub) => sub.setName('unlink').setDescription('Disconnect your Last.fm account'))
  .addSubcommand((sub) => sub.setName('me').setDescription('Show your Last.fm connection status'))
  .addSubcommand((sub) =>
    sub
      .setName('config')
      .setDescription('Turn scrobbling on or off')
      .addStringOption((opt) =>
        opt
          .setName('power')
          .setDescription('Enable or disable scrobbling')
          .setRequired(true)
          .addChoices({ name: 'Power On', value: 'on' }, { name: 'Power Off', value: 'off' }),
      ),
  );

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'help') return help.execute(interaction);
  if (sub === 'login') return login.execute(interaction);
  if (sub === 'unlink') return unlink.execute(interaction);
  if (sub === 'me') return me.execute(interaction);
  if (sub === 'config') return config.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();
  if (!sub || sub === 'help') return help.executePrefix(message);
  if (sub === 'login' || sub === 'connect') return login.executePrefix(message);
  if (sub === 'unlink' || sub === 'disconnect') return unlink.executePrefix(message);
  if (sub === 'me' || sub === 'status') return me.executePrefix(message);
  if (sub === 'config') return config.executePrefix(message, args.slice(1));
  return help.executePrefix(message);
}
