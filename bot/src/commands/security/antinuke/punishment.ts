import { buildAntinukePunishmentUI } from '@/commands/security/antinuke/ui/buildAntinukePunishmentUI';

export async function execute(interaction: any) {
  const enabled = true;

  return interaction.reply(buildAntinukePunishmentUI(interaction.user, enabled));
}

export async function executePrefix(message: any) {
  const enabled = false;

  return message.reply(buildAntinukePunishmentUI(message.author, enabled));
}
