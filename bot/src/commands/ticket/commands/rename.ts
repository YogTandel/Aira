import { canAccessTicket } from '@/ticket/access';
import { requireOpenTicket } from '@/commands/ticket/utils/requireTicket';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  const ticket = await requireOpenTicket(interaction);
  if (!ticket) return;

  if (!canAccessTicket(interaction.member, ticket)) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You cannot rename this ticket.`, true),
    );
  }

  const name = interaction.options.getString('name', true)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .slice(0, 100);

  if (!name) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Invalid channel name.`, true),
    );
  }

  await interaction.channel.setName(name, `Renamed by ${interaction.user.tag}`);

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Ticket renamed to **${name}**.`),
  );
}
