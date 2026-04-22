import { MessageFlags } from 'discord.js';
import { buildWhitelistHelpUI } from '@/commands/security/whitelist/ui/HelpUI';

export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildWhitelistHelpUI(interaction.client, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

export async function executePrefix(message: any) {
  return message.reply({
    components: [buildWhitelistHelpUI(message.client, message.author)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}
