import { MessageFlags } from 'discord.js';
import { buildJailHelpUI } from '@/commands/security/jail/ui/HelpUI';
import { getBotProfile } from '@/utils/getBotProfile';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const profile = await getBotProfile(interaction.guildId);

  return interaction.reply({
    components: [buildJailHelpUI(interaction.client, interaction.user, profile)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const profile = await getBotProfile(message.guildId);

  return message.reply({
    components: [buildJailHelpUI(message.client, message.author, profile)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}
