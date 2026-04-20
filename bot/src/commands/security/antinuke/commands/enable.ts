import { buildAntinukeToggleUI } from '@/commands/security/antinuke/ui/buildAntinukeToggleUI';

export async function execute(interaction: any) {
  const enabled = true;

  return interaction.reply(buildAntinukeToggleUI(interaction.user, enabled));
}

export async function executePrefix(message: any) {
  const enabled = true;

  return message.reply(buildAntinukeToggleUI(message.author, enabled));
}
