import {
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';

import { buildInvitesHelpUI } from '@/commands/invites/ui/HelpUI';
import {
  addBonusInvites,
  getInviteStat,
  getLeaderboard,
  removeInvites,
  resetGuildInvites,
  totalInvites,
} from '@/invites/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildInvitesHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeInvites(interaction: any) {
  const target = interaction.options.getUser('member') ?? interaction.user;
  const stat = await getInviteStat(interaction.guildId, target.id);
  const total = totalInvites(stat);

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`${icons.utility} Invite Stats`)
    .setDescription(`Stats for ${target}`)
    .addFields(
      { name: 'Total', value: String(total), inline: true },
      { name: 'Regular', value: String(stat.regular), inline: true },
      { name: 'Bonus', value: String(stat.bonus), inline: true },
      { name: 'Leaves', value: String(stat.leaves), inline: true },
    );

  return interaction.reply({ embeds: [embed] });
}

export async function executeLeaderboard(interaction: any) {
  const rows = await getLeaderboard(interaction.guildId, 10);
  const lines: string[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const total = totalInvites(row);
    if (total <= 0) continue;
    lines.push(`**${i + 1}.** <@${row.userId}> — **${total}** invites`);
  }

  if (!lines.length) {
    return interaction.reply(
      buildSimpleReply(`${icons.info} No invite data yet.`, false),
    );
  }

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`${icons.utility} Invite Leaderboard`)
    .setDescription(lines.join('\n'));

  return interaction.reply({ embeds: [embed] });
}

function requireAdmin(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return buildSimpleReply(`${icons.cross} Administrator permission required.`, true);
  }
  return null;
}

export async function executeAdd(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const member = interaction.options.getUser('member', true);
  const amount = interaction.options.getInteger('amount', true);

  await addBonusInvites(interaction.guildId, member.id, amount);
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Added **${amount}** bonus invites to ${member}.`, false),
  );
}

export async function executeRemove(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const member = interaction.options.getUser('member', true);
  const amount = interaction.options.getInteger('amount', true);

  await removeInvites(interaction.guildId, member.id, amount);
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Removed **${amount}** invites from ${member}.`, false),
  );
}

export async function executeReset(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const count = await resetGuildInvites(interaction.guildId);
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Reset invite data (${count} records removed).`, false),
  );
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildInvitesHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefixInvites(message: any, args: string[]) {
  const target = message.mentions.users.first() ?? message.author;
  const stat = await getInviteStat(message.guildId, target.id);
  const total = totalInvites(stat);

  return message.reply(
    buildSimpleReply(
      `${icons.utility} **${target.tag}** — ${total} invites (${stat.regular} regular, ${stat.bonus} bonus, ${stat.leaves} leaves)`,
      false,
    ),
  );
}

export async function executePrefixLeaderboard(message: any) {
  const rows = await getLeaderboard(message.guildId, 10);
  const lines = rows
    .map((row, i) => {
      const total = totalInvites(row);
      if (total <= 0) return null;
      return `**${i + 1}.** <@${row.userId}> — **${total}**`;
    })
    .filter(Boolean);

  if (!lines.length) {
    return message.reply(buildSimpleReply(`${icons.info} No invite data yet.`, false));
  }

  return message.reply(
    buildSimpleReply(`${icons.utility} **Invite Leaderboard**\n${lines.join('\n')}`, false),
  );
}
