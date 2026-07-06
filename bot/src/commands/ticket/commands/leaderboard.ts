import { MessageFlags } from 'discord.js';

import { getStaffLeaderboard } from '@/ticket/db/ticketDb';
import { buildSimpleUI } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply({
      components: [buildSimpleUI(`${icons.cross} This only works in a server.`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const rows = await getStaffLeaderboard(interaction.guild.id);

  const lines =
    rows.length > 0
      ? rows.map((r, i) => `**${i + 1}.** <@${r.userId}> — **${r.ticketsClosed}** closed`).join('\n')
      : '> No closed tickets recorded yet.';

  return interaction.reply({
    components: [
      buildSimpleUI([`${icons.ticket} **Ticket Leaderboard**`, ``, lines].join('\n')),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
