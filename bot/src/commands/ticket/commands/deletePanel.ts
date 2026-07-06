import { MessageFlags } from 'discord.js';

import { buildDeletePanelSelectUI } from '@/commands/ticket/ui/DeletePanelUI';
import { listGuildPanels } from '@/ticket/db/ticketDb';
import { canManageTickets } from '@/ticket/permissions';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This only works in a server.`, true),
    );
  }

  if (!canManageTickets(interaction.member)) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You need **Manage Server** to manage tickets.`, true),
    );
  }

  const panels = await listGuildPanels(interaction.guild.id);
  if (!panels.length) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} No ticket panels configured on this server.`, true),
    );
  }

  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildDeletePanelSelectUI(panels, avatar, interaction.user.id)],
    flags: MessageFlags.IsComponentsV2,
  });
}
