import { OverwriteType, PermissionFlagsBits } from 'discord.js';

import { canAccessTicket } from '@/ticket/access';
import { requireOpenTicket } from '@/commands/ticket/utils/requireTicket';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  const ticket = await requireOpenTicket(interaction);
  if (!ticket) return;

  if (!canAccessTicket(interaction.member, ticket)) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You cannot manage this ticket.`, true),
    );
  }

  const target = interaction.options.getMentionable('target', true);

  await interaction.channel.permissionOverwrites.edit(target.id, {
    ViewChannel: true,
    SendMessages: true,
    ReadMessageHistory: true,
    type: target.user ? OverwriteType.Member : OverwriteType.Role,
  });

  const label = target.user ? `<@${target.id}>` : `<@&${target.id}>`;
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Added ${label} to this ticket.`),
  );
}
