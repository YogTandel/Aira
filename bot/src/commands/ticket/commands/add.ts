import { ChannelType, OverwriteType } from 'discord.js';

import { canAccessTicketResolved } from '@/ticket/access';
import { requireOpenTicket } from '@/commands/ticket/utils/requireTicket';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

function isRoleTarget(target: any): boolean {
  return Boolean(target?.permissions) && !target?.user && target?.bot === undefined;
}

function targetLabel(target: any, isRole: boolean) {
  return isRole ? `<@&${target.id}>` : `<@${target.id}>`;
}

function isThreadChannel(channel: any): boolean {
  if (typeof channel?.isThread === 'function') return channel.isThread();
  return (
    channel?.type === ChannelType.PublicThread ||
    channel?.type === ChannelType.PrivateThread ||
    channel?.type === ChannelType.AnnouncementThread
  );
}

async function resolveGuildChannel(interaction: any) {
  let channel = interaction.channel;
  if (!channel?.id) return null;

  const needsFetch =
    !isThreadChannel(channel) && typeof channel.permissionOverwrites?.edit !== 'function';

  if (needsFetch && interaction.guild) {
    channel =
      interaction.guild.channels.cache.get(channel.id) ??
      (await interaction.guild.channels.fetch(channel.id).catch(() => null));
  }

  return channel;
}

export async function execute(interaction: any) {
  const ticket = await requireOpenTicket(interaction);
  if (!ticket) return;

  if (!(await canAccessTicketResolved(interaction.member, ticket))) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You cannot manage this ticket.`, true),
    );
  }

  const channel = await resolveGuildChannel(interaction);
  if (!channel) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This command only works in a ticket channel.`, true),
    );
  }

  const target = interaction.options.getMentionable('target', true);
  const isRole = isRoleTarget(target);
  const label = targetLabel(target, isRole);

  try {
    if (isThreadChannel(channel)) {
      if (isRole) {
        return interaction.reply(
          buildSimpleReply(
            `${icons.cross} Roles can’t be added to thread tickets. Add a user instead.`,
            true,
          ),
        );
      }

      if (typeof channel.members?.add !== 'function') {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} Couldn’t access this thread to add members.`, true),
        );
      }

      await channel.members.add(target.id);
    } else {
      if (typeof channel.permissionOverwrites?.edit !== 'function') {
        return interaction.reply(
          buildSimpleReply(
            `${icons.cross} This channel doesn’t support permission overwrites.`,
            true,
          ),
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
