import { MessageFlags } from 'discord.js';
import { getBotProfile } from '@/utils/getBotProfile';
import { buildScamHelpUI } from '@/commands/security/scam/ui/HelpUI';

export async function execute(interaction: any) {
  const profile = await getBotProfile(interaction.guildId);
  return interaction.reply({
    components: [buildScamHelpUI(interaction.client, interaction.user, profile)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

export async function executePrefix(message: any) {
  const profile = await getBotProfile(message.guildId);
  return message.reply({
    components: [buildScamHelpUI(message.client, message.author, profile)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}
