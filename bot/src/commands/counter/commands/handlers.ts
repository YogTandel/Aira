import { ChannelType, MessageFlags, PermissionFlagsBits } from 'discord.js';

import { buildCounterHelpUI } from '@/commands/counter/ui/HelpUI';
import { deleteCounterByChannel, deleteGuildCounters, upsertCounter } from '@/counter/db';
import { detectCounterType } from '@/counter/placeholders';
import { refreshGuildCounter } from '@/counter/manager';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

function requireManageChannels(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    return buildSimpleReply(`${icons.cross} You need **Manage Channels** permission.`, true);
  }
  return null;
}

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildCounterHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeEnable(interaction: any) {
  const denied = requireManageChannels(interaction);
  if (denied) return interaction.reply(denied);

  const channel = interaction.options.getChannel('channel', true);
  const template = interaction.options.getString('name', true);

  if (channel.type !== ChannelType.GuildVoice) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Counter channel must be a **voice channel**.`, true),
    );
  }

  const counterType = detectCounterType(template);
  if (!counterType) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Template must include a placeholder like \`{MemberCount}\`.`,
        true,
      ),
    );
  }

  await upsertCounter(interaction.guildId, channel.id, template, counterType);
  await refreshGuildCounter(interaction.client, interaction.guildId, channel.id);

  return interaction.reply(
    buildSimpleReply(
      `${icons.tick} Counter enabled on ${channel} with template: \`${template}\``,
      false,
    ),
  );
}

export async function executeDisable(interaction: any) {
  const denied = requireManageChannels(interaction);
  if (denied) return interaction.reply(denied);

  const scope = interaction.options.getString('scope');
  const channel = interaction.options.getChannel('channel');

  if (scope === 'all') {
    const count = await deleteGuildCounters(interaction.guildId);
    return interaction.reply(
      buildSimpleReply(`${icons.tick} Removed ${count} counter(s).`, false),
    );
  }

  if (!channel) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Provide a channel or use \`scope: all\`.`, true),
    );
  }

  const removed = await deleteCounterByChannel(interaction.guildId, channel.id);
  if (!removed) {
    return interaction.reply(
      buildSimpleReply(`${icons.info} No counter configured for ${channel}.`, false),
    );
  }

  return interaction.reply(buildSimpleReply(`${icons.tick} Counter removed from ${channel}.`, false));
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildCounterHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefixEnable(message: any, args: string[]) {
  if (!message.member?.permissions?.has(PermissionFlagsBits.ManageChannels)) {
    return message.reply(buildSimpleReply(`${icons.cross} You need **Manage Channels**.`, false));
  }

  const channel = message.mentions.channels.first();
  const template = args.filter((a) => !a.startsWith('<#')).join(' ').replace(/^["']|["']$/g, '');

  if (!channel || channel.type !== ChannelType.GuildVoice) {
    return message.reply(
      buildSimpleReply(`${icons.info} Usage: \`counter enable #voice "Members: {MemberCount}"\``, false),
    );
  }

  const counterType = detectCounterType(template);
  if (!counterType) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Template must include a placeholder like \`{MemberCount}\`.`, false),
    );
  }

  await upsertCounter(message.guildId, channel.id, template, counterType);
  await refreshGuildCounter(message.client, message.guildId, channel.id);

  return message.reply(
    buildSimpleReply(`${icons.tick} Counter enabled on ${channel}.`, false),
  );
}

export async function executePrefixDisable(message: any, args: string[]) {
  if (!message.member?.permissions?.has(PermissionFlagsBits.ManageChannels)) {
    return message.reply(buildSimpleReply(`${icons.cross} You need **Manage Channels**.`, false));
  }

  if (args[0]?.toLowerCase() === 'all') {
    const count = await deleteGuildCounters(message.guildId);
    return message.reply(buildSimpleReply(`${icons.tick} Removed ${count} counter(s).`, false));
  }

  const channel = message.mentions.channels.first();
  if (!channel) {
    return message.reply(
      buildSimpleReply(`${icons.info} Usage: \`counter disable #channel\` or \`counter disable all\``, false),
    );
  }

  const removed = await deleteCounterByChannel(message.guildId, channel.id);
  return message.reply(
    buildSimpleReply(
      removed ? `${icons.tick} Counter removed.` : `${icons.info} No counter on that channel.`,
      false,
    ),
  );
}
