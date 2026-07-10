import { MessageFlags } from 'discord.js';

import { buildSpotifyHelpUI } from '@/commands/spotify/ui';
import { buildSimpleReply } from '@/ui/SimpleUI';

export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildSpotifyHelpUI(interaction.client, interaction.guild)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefix(message: any) {
  return message.reply({
    components: [buildSpotifyHelpUI(message.client, message.guild)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export function buildSpotifyPrefixHelp() {
  return buildSimpleReply(
    [
      `**Spotify commands**`,
      `> \`spotify help\` · \`spotify link\` · \`spotify unlink\` · \`spotify me\``,
      `> \`spotify playlists\` · \`spotify playlist <name>\``,
      `> \`spotify liked\` · \`spotify recent\``,
    ].join('\n'),
    false,
  );
}
