import { ChannelType, EmbedBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';

import { buildGiveawayHelpUI } from '@/commands/giveaway/ui/HelpUI';
import { getGiveaway, getGuildGiveaways } from '@/giveaway/db';
import {
  createGiveawayFlow,
  endGiveawayById,
  getActiveGiveaways,
  parseDuration,
  rerollGiveaway,
} from '@/giveaway/manager';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

function requireManageGuild(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return buildSimpleReply(`${icons.cross} You need **Manage Server** permission.`, true);
  }
  return null;
}

function resolveTextChannel(interaction: any) {
  const channel = interaction.channel;
  if (!channel?.isTextBased() || channel.type === ChannelType.GuildVoice) {
    return null;
  }
  return channel;
}

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildGiveawayHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeCreate(interaction: any) {
  const denied = requireManageGuild(interaction);
  if (denied) return interaction.reply(denied);

  const channel = resolveTextChannel(interaction);
  if (!channel) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Use a text channel.`, true));
  }

  const winners = interaction.options.getInteger('winners', true);
  const timeStr = interaction.options.getString('time', true);
  const prize = interaction.options.getString('prize', true);
  const requirement = interaction.options.getString('requirement') ?? 'none';
  const reqValue = interaction.options.getString('requirement_value');
  const image = interaction.options.getString('image');

  const durationMs = parseDuration(timeStr);
  if (!durationMs) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Invalid time. Use e.g. \`30m\`, \`2h\`, \`1d\`.`, true),
    );
  }

  if (requirement === 'invites' && (!reqValue || isNaN(parseInt(reqValue, 10)))) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Invite requirement needs a number value.`, true),
    );
  }

  if (requirement === 'roles' && (!reqValue || !interaction.guild.roles.cache.has(reqValue))) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Role requirement needs a valid role ID.`, true),
    );
  }

  await createGiveawayFlow(channel, {
    prize: prize.slice(0, 256),
    hostedBy: interaction.user.id,
    winnerCount: winners,
    durationMs,
    embedImageUrl: image,
    requirementType: requirement as 'none' | 'invites' | 'roles',
    requirementValue: reqValue,
  });

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Giveaway started in ${channel}!`, true),
  );
}

export async function executeEnd(interaction: any) {
  const denied = requireManageGuild(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const result = await endGiveawayById(interaction.client, messageId);
  if (!result) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Giveaway not found.`, true));
  }

  return interaction.reply(buildSimpleReply(`${icons.tick} Giveaway ended.`, true));
}

export async function executeReroll(interaction: any) {
  const denied = requireManageGuild(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const winners = await rerollGiveaway(interaction.client, messageId);
  if (!winners) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Ended giveaway not found.`, true),
    );
  }

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Rerolled — ${winners.length} winner(s).`, true),
  );
}

export async function executeListEntries(interaction: any) {
  const messageId = interaction.options.getString('message_id', true);
  const gw = await getGiveaway(messageId);
  if (!gw) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Giveaway not found.`, true));
  }

  const list =
    gw.entries.length > 0
      ? gw.entries.map((id, i) => `${i + 1}. <@${id}>`).join('\n')
      : 'No entries.';

  return interaction.reply({
    content: `**Entries (${gw.entries.length})**\n${list}`,
    flags: MessageFlags.Ephemeral,
  });
}

export async function executeGetData(interaction: any) {
  const messageId = interaction.options.getString('message_id', true);
  const gw = await getGiveaway(messageId);
  if (!gw) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Giveaway not found.`, true));
  }

  const embed = new EmbedBuilder()
    .setTitle(gw.prize)
    .setColor(gw.ended ? 0xed4245 : 0x5865f2)
    .addFields(
      { name: 'Message ID', value: gw.messageId, inline: true },
      { name: 'Winners', value: String(gw.winnerCount), inline: true },
      { name: 'Entries', value: String(gw.entries.length), inline: true },
      { name: 'Ended', value: gw.ended ? 'Yes' : 'No', inline: true },
      { name: 'Expires', value: gw.expiresAt, inline: true },
      { name: 'Requirement', value: `${gw.requirementType}${gw.requirementValue ? `: ${gw.requirementValue}` : ''}`, inline: true },
    );

  return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

export async function executeGetAll(interaction: any) {
  const rows = await getActiveGiveaways();
  const guildRows = rows.filter((r) => r.guildId === interaction.guildId);

  if (!guildRows.length) {
    return interaction.reply(buildSimpleReply(`${icons.info} No active giveaways.`, true));
  }

  const lines = guildRows.map(
    (r) => `• **${r.prize}** — <#${r.channelId}> (\`${r.messageId}\`) — ${r.entries.length} entries`,
  );

  return interaction.reply({
    content: `**Active Giveaways**\n${lines.join('\n')}`,
    flags: MessageFlags.Ephemeral,
  });
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildGiveawayHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
