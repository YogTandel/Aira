import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { formatUserDisplay } from '@/commands/utility/shared/profileMedia';
import { type UserInfoData } from '@/commands/utility/userinfo/utils/getUserInfo';

function formatBadges(badges: string[]) {
  if (badges.length === 1 && badges[0] === 'None') return '> No badges';
  return badges.map((badge) => `> ${icons.tick} ${badge}`).join('\n');
}

export function buildUserInfoUI(
  user: any,
  info: UserInfoData,
  mentionUser: boolean,
  requestedBy?: any,
) {
  const avatar = user.displayAvatarURL({ size: 1024 }) ?? user.defaultAvatarURL;
  const created = `<t:${Math.floor(info.createdTimestamp / 1000)}:R>`;
  const createdFull = `<t:${Math.floor(info.createdTimestamp / 1000)}:f>`;
  const accountType = info.isBot ? `${icons.bot} Bot` : `${icons.user} User`;

  const container = new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `${icons.user} **${info.displayName}** (@${info.username})`,
        ),
        new TextDisplayBuilder().setContent(
          `> Profile for ${formatUserDisplay(user, mentionUser)}\n> ID \`${info.id}\``,
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Account**`),
      new TextDisplayBuilder().setContent(
        [
          `> ${icons.time} **Created:** ${createdFull} (${created})`,
          `> **Type:** ${accountType}`,
          `> **Banner:** ${info.hasBanner ? `${icons.tick} Set` : `${icons.cross} Not set`}`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Badges**`),
      new TextDisplayBuilder().setContent(formatBadges(info.badges)),
    );

  if (info.member) {
    const joined = info.member.joinedTimestamp
      ? `<t:${Math.floor(info.member.joinedTimestamp / 1000)}:f>`
      : 'Unknown';
    const joinedRel = info.member.joinedTimestamp
      ? `<t:${Math.floor(info.member.joinedTimestamp / 1000)}:R>`
      : '';

    container
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **Server Member**`),
        new TextDisplayBuilder().setContent(
          [
            `> ${icons.time} **Joined:** ${joined}${joinedRel ? ` (${joinedRel})` : ''}`,
            info.member.nickname ? `> **Nickname:** \`${info.member.nickname}\`` : null,
            `> **Status:** \`${info.member.status}\``,
            info.member.voiceChannelId
              ? `> ${icons.voice} **In Voice:** <#${info.member.voiceChannelId}>`
              : null,
            info.member.boostingSince
              ? `> ${icons.crown} **Boosting since:** <t:${Math.floor(info.member.boostingSince / 1000)}:R>`
              : null,
            info.member.timeoutUntil && info.member.timeoutUntil > Date.now()
              ? `> ${icons.warn} **Timed out until:** <t:${Math.floor(info.member.timeoutUntil / 1000)}:R>`
              : null,
            info.member.pending ? `> ${icons.info} **Membership screening pending**` : null,
            `> **Server Avatar:** ${info.hasServerAvatar ? `${icons.tick} Set` : `${icons.cross} Default`}`,
            `> **Server Banner:** ${info.hasServerBanner ? `${icons.tick} Set` : `${icons.cross} Not set`}`,
          ]
            .filter(Boolean)
            .join('\n'),
        ),
      );

    if (info.member.roleCount > 0) {
      const roleLines = [
        `> **Highest Role:** ${info.member.highestRole ?? 'None'}`,
        `> **Roles** (\`${info.member.roleCount}\`): ${info.member.roles.join(', ')}`,
      ];

      if (info.member.roleCount > info.member.roles.length) {
        roleLines.push(
          `> -# +${info.member.roleCount - info.member.roles.length} more roles not shown`,
        );
      }

      container
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`- **Roles**`),
          new TextDisplayBuilder().setContent(roleLines.join('\n')),
        );
    }
  }

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        requestedBy
          ? `-# Requested by **${requestedBy.globalName ?? requestedBy.username}**`
          : `-# User information snapshot`,
      ),
    );

  return container;
}
