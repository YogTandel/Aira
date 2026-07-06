import { MessageFlags } from 'discord.js';

import { getGuildTicketStats } from '@/ticket/db/ticketDb';
import { buildSimpleUI } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply({
      components: [buildSimpleUI(`${icons.cross} This only works in a server.`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const stats = await getGuildTicketStats(interaction.guild.id);

  return interaction.reply({
    components: [
      buildSimpleUI(
        [
          `${icons.ticket} **Ticket Statistics**`,
          ``,
          `> **Open:** ${stats.open}`,
          `> **Closed:** ${stats.closed}`,
          `> **Total:** ${stats.total}`,
        ].join('\n'),
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
