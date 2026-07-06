import { MessageFlags } from 'discord.js';

import { countGuildPanels } from '@/ticket/db/ticketDb';
import { canManageTickets } from '@/ticket/permissions';
import { buildPanelManagementUI } from '@/commands/ticket/ui/SetupUI';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This command can only be used in a server.`, true),
    );
  }

  if (!canManageTickets(interaction.member)) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You need **Manage Server** to set up tickets.`, true),
    );
  }

  const panelCount = await countGuildPanels(interaction.guild.id);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildPanelManagementUI(panelCount, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefix(message: any) {
  if (!message.guild || !message.member) return;

  if (!canManageTickets(message.member)) {
    return message.reply(
      buildSimpleReply(`${icons.cross} You need **Manage Server** to set up tickets.`),
    );
  }

  const panelCount = await countGuildPanels(message.guild.id);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildPanelManagementUI(panelCount, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
