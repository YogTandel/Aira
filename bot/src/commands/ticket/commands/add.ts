import { OverwriteType } from 'discord.js';

import { canAccessTicketResolved } from '@/ticket/access';
import { requireOpenTicket } from '@/commands/ticket/utils/requireTicket';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

function isRoleTarget(target: any): boolean {
  // Role has permissions bitfield and no user/bot fields.
  return Boolean(target?.permissions) && !target?.user && target?.bot === undefined;
}

function targetLabel(target: any, isRole: boolean) {
  return isRole ? `<@&${target.id}>` : `<@${target.id}>`;
}

export async function execute(interaction: any) {
  const ticket = await requireOpenTicket(interaction);
  if (!ticket) return;

  if (!(await canAccessTicketResolved(interaction.member, ticket))) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You cannot manage this ticket.`, true),
    );
  }

  const channel = interaction.channel;
  if (!channel) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This command only works in a ticket channel.`, true),
    );
  }

  const target = interaction.options.getMentionable('target', true);
  const isRole = isRoleTarget(target);
  const label = targetLabel(target, isRole);

  try {
    if (channel.isThread?.()) {
      if (isRole) {
        return interaction.reply(
          buildSimpleReply(
            `${icons.cross} Roles can’t be added to thread tickets. Add a user instead.`,
            true,
          ),
        );
      }

      await channel.members.add(target.id);
    } else {
      if (!channel.permissionOverwrites?.edit) {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} This channel doesn’t support permission overwrites.`, true),
        );
      }

      await channel.permissionOverwrites.edit(
        target.id,
        {
          ViewChannel: true,
          SendMessages: true,
          AttachFiles: true,
          ReadMessageHistory: true,
          AddReactions: true,
        },
        {
          type: isRole ? OverwriteType.Role : OverwriteType.Member,
          reason: `Ticket add by ${interaction.user.tag}`,
        },
      );
    }
  } catch (err: any) {
    const msg = err?.message ?? 'Unknown error';
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Couldn’t add ${label}. Check my **Manage Channels** / thread permissions.\n-# ${msg}`,
        true,
      ),
    );
  }

  return interaction.reply(buildSimpleReply(`${icons.tick} Added ${label} to this ticket.`));
}
