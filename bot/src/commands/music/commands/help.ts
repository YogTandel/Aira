import { MessageFlags } from 'discord.js';

import { buildMusicHelpUI } from '@/commands/music/help/ui/HelpUI';
import { getGuildPrefix } from '@/utils/getGuildPrefix';

export async function execute(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);

  return interaction.reply({
    components: [buildMusicHelpUI(interaction.client, interaction.guild, interaction.user, prefix)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

export async function executePrefix(message: any) {
  const prefix = await getGuildPrefix(message.guildId);

  return message.reply({
    components: [buildMusicHelpUI(message.client, message.guild, message.author, prefix)],
    flags: MessageFlags.IsComponentsV2,
  });
}
