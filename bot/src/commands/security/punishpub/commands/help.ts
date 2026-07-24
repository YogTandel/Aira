import { MessageFlags } from 'discord.js';

import { buildPunishPubHelpUI } from '@/commands/security/punishpub/ui/HelpUI';
import { getBotProfile } from '@/utils/getBotProfile';

export async function execute(interaction: any) {
  const profile = await getBotProfile(interaction.guildId);
  return interaction.reply({
    components: [buildPunishPubHelpUI(interaction.client, interaction.user, profile)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

export async function executePrefix(message: any) {
  const profile = await getBotProfile(message.guildId);
  return message.reply({
    components: [buildPunishPubHelpUI(message.client, message.author, profile)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}
