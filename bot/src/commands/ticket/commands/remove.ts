import { requireOpenTicket } from '@/commands/ticket/utils/requireTicket';
import { canAccessTicket } from '@/ticket/access';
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

  if (target.id === ticket.openerId) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Cannot remove the ticket opener.`, true),
    );
  }

  await interaction.channel.permissionOverwrites.delete(target.id);

  const label = target.user ? `<@${target.id}>` : `<@&${target.id}>`;
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Removed ${label} from this ticket.`),
  );
}
