import { buildAntinukeStatusUI } from '@/commands/security/antinuke/ui/buildAntinukeStatusUI';

export async function execute(interaction: any) {
  const enabled = false;

  return interaction.reply(buildAntinukeStatusUI(interaction.user, enabled));
}

export async function executePrefix(message: any) {
  const enabled = false;

  return message.reply(buildAntinukeStatusUI(message.author, enabled));
}
