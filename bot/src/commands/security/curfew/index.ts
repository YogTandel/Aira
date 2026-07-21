import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { hasCurfewAccess } from '@/commands/security/curfew/utils/curfewPermission';
import * as config from './commands/config';
import * as help from './commands/help';

// Merged into `/security curfew ...` — keep prefix access, skip its own slash slot.
export const skipSlashDeploy = true;

export const data = new SlashCommandBuilder()
  .setName('curfew')
  .setDescription("Schedule a daily window that removes everyone's Administrator permission")
  .addSubcommand((sub) => sub.setName('help').setDescription('Show curfew help'))
  .addSubcommand((sub) =>
    sub.setName('config').setDescription('Configure the curfew schedule and options'),
  );

export const aliases = ['nightmode'];

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'help') return help.execute(interaction);

  const allowed = await hasCurfewAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (sub === 'config') return config.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args.shift()?.toLowerCase();

  if (!sub || sub === 'help') return help.executePrefix(message);

  const allowed = await hasCurfewAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  if (sub === 'config') return config.executePrefix(message);

  return help.executePrefix(message);
}
