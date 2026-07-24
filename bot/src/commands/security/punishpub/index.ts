import { SlashCommandBuilder } from 'discord.js';

import { MAX_FLAG_AMOUNT } from '@/security/punishPub/constants';
import * as config from './commands/config';
import * as help from './commands/help';

// Merged into `/security punishpub ...` — keep bare prefix `punishpub`, skip its own slash slot.
export const skipSlashDeploy = true;

export const data = new SlashCommandBuilder()
  .setName('punishpub')
  .setDescription('Punish members who send too many advertisement / invite links')
  .addSubcommand((sub) => sub.setName('help').setDescription('Show PunishPub help'))
  .addSubcommand((sub) =>
    sub
      .setName('config')
      .setDescription('Enable or disable PunishPub and set the flag limit / punishment')
      .addStringOption((opt) =>
        opt
          .setName('status')
          .setDescription('Enable or disable PunishPub')
          .setRequired(true)
          .addChoices({ name: 'ON', value: 'on' }, { name: 'OFF', value: 'off' }),
      )
      .addNumberOption((opt) =>
        opt
          .setName('amount')
          .setDescription('Max advertisement flags before punishment (required when enabling)')
          .setRequired(false)
          .setMinValue(1)
          .setMaxValue(MAX_FLAG_AMOUNT),
      )
      .addStringOption((opt) =>
        opt
          .setName('punishement')
          .setDescription('Punishment when the flag limit is reached (required when enabling)')
          .setRequired(false)
          .addChoices(
            { name: 'BAN', value: 'ban' },
            { name: 'KICK', value: 'kick' },
            { name: 'MUTE', value: 'mute' },
          ),
      ),
  );

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'help') return help.execute(interaction);
  if (sub === 'config') return config.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();

  if (!sub || sub === 'help') return help.executePrefix(message);

  if (sub === 'config') {
    args.shift();
    return config.executePrefix(message, args);
  }

  // Bare: punishpub on 3 mute | punishpub off
  return config.executePrefix(message, args);
}
