import { MessageFlags } from 'discord.js';
import { buildAntinukeHelpUI } from '@/commands/security/antinuke/ui/buildAntinukeHelpUI';

export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildAntinukeHelpUI(interaction.client, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

export async function executePrefix(message: any) {
  return message.reply({
    components: [buildAntinukeHelpUI(message.client, message.author)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}
