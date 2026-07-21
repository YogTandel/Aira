import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { hasScamAccess } from '@/commands/security/scam/utils/scamPermission';
import * as help from './commands/help';
import * as setup from './commands/setup';

// Merged into `/security scam ...` — keep prefix access, skip its own slash slot.
export const skipSlashDeploy = true;

export const data = new SlashCommandBuilder()
  .setName('scam')
  .setDescription('Scam image shield — catch scam images with hashing and OCR')
  .addSubcommand((sub) => sub.setName('help').setDescription('Show scam shield help'))
  .addSubcommand((sub) =>
    sub.setName('setup').setDescription('Configure scam image logging, action, and flagging'),
  );

export const aliases = ['antiscam'];

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'help') return help.execute(interaction);

  const allowed = await hasScamAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (sub === 'setup') return setup.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args.shift()?.toLowerCase();

  if (!sub || sub === 'help') return help.executePrefix(message);

  const allowed = await hasScamAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  if (sub === 'setup') return setup.executePrefix(message);

  return help.executePrefix(message);
}
