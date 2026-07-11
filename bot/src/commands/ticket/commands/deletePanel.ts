import { MessageFlags } from 'discord.js';

import { buildDeletePanelConfirmUI } from '@/commands/ticket/ui/DeletePanelUI';
import { getPanelByName, listGuildPanels } from '@/ticket/db/ticketDb';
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

  const name = interaction.options.getString('name', true).trim();
  const panel = await getPanelByName(interaction.guild.id, name);
  if (!panel) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} No panel named \`${name}\`. Check \`/ticket settings\` for panel names.`,
        true,
      ),
    );
  }

  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildDeletePanelConfirmUI(panel, avatar, interaction.user.id)],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

export async function autocomplete(interaction: any) {
  if (!interaction.guild) {
    return interaction.respond([]);
  }

  const focused = interaction.options.getFocused(true);
  if (focused.name !== 'name') {
    return interaction.respond([]);
  }

  const panels = await listGuildPanels(interaction.guild.id);
  const q = String(focused.value ?? '').trim().toLowerCase();

  const choices = panels
    .map((p, i) => {
      const label = (p.name?.trim() || p.title?.trim() || `Panel ${i + 1}`).slice(0, 100);
      return { name: label, value: label };
    })
    .filter((c) => !q || c.name.toLowerCase().includes(q))
    .slice(0, 25);

  return interaction.respond(choices);
}
