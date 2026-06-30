import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import {
  formatMemberStats,
  type MemberStats,
} from '@/commands/utility/membercount/utils/getMemberStats';

function formatNum(n: number) {
  return n.toLocaleString();
}

export function buildMemberCountUI(guild: any, stats: MemberStats, requestedBy?: any) {
  const { humanPct, botPct, onlinePct } = formatMemberStats(stats);
  const icon = guild.iconURL({ size: 1024 }) ?? undefined;
  const created = guild.createdTimestamp
    ? `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`
    : 'Unknown';

  const container = new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`${icons.server} **${guild.name}**`),
        new TextDisplayBuilder().setContent(
          `> Member breakdown for this server\n> Created ${created}`,
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(
          icon ?? 'https://cdn.discordapp.com/embed/avatars/0.png',
        ),
      ),
  );

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Member Overview**`),
      new TextDisplayBuilder().setContent(
        [
          `> ${icons.users} **Total:** \`${formatNum(stats.total)}\``,
          `> ${icons.user} **Humans:** \`${formatNum(stats.humans)}\` (${humanPct})`,
          `> ${icons.bot} **Bots:** \`${formatNum(stats.bots)}\` (${botPct})`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Activity**`),
      new TextDisplayBuilder().setContent(
        stats.partial
          ? [
              `> ${icons.tick} **Online (approx):** \`${formatNum(stats.online)}\` (${onlinePct})`,
              `> ${icons.nothing} **Offline / unknown:** \`${formatNum(stats.offline)}\``,
            ].join('\n')
          : [
              `> ${icons.tick} **Online:** \`${formatNum(stats.online)}\``,
              `> ${icons.warn} **Idle:** \`${formatNum(stats.idle)}\``,
              `> ${icons.cross} **DND:** \`${formatNum(stats.dnd)}\``,
              `> ${icons.nothing} **Offline:** \`${formatNum(stats.offline)}\``,
            ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Server Details**`),
      new TextDisplayBuilder().setContent(
        [
          `> ${icons.crown} **Boosters:** \`${formatNum(stats.boosters)}\``,
          `> ${icons.channel} **Channels:** \`${formatNum(stats.channels)}\``,
          `> ${icons.role} **Roles:** \`${formatNum(stats.roles)}\``,
          `> **Server ID:** \`${guild.id}\``,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  const footer = requestedBy
    ? `-# Requested by **${requestedBy.globalName ?? requestedBy.username}**`
    : `-# Member count snapshot`;

  if (stats.partial) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `${footer}\n-# ${icons.info} Activity uses approximate online count — enable Presence intent for idle/DND breakdown`,
      ),
    );
  } else {
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(footer));
  }

  return container;
}
