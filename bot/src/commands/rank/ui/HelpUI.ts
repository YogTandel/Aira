import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export function buildRankHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.rank} **Rank Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `Award XP for chatting and reward level milestones with roles.`,
              `> ${icons.info} **Disabled by default** — run \`${p}rank config enabled:true\` to turn on XP gain for this server.`,
              ``,
              `> \`${p}rank show [user]\` — View a rank card`,
              `> \`${p}rank leaderboard\` — Top levels in this server`,
              `> \`${p}rank help\` — Show this help`,
              ``,
              `**Admin:** \`config\`, \`announce\`, \`message\`, \`ignore-channels\`, \`set-cooldown\`, \`ureset\`, \`reset-guild\``,
              `**Manage Server:** \`roles add|remove|list\` — configure level-up role rewards`,
              `**Permissions:** Everyone (admin subcommands require Administrator/Manage Server)`,
              `**Aliases:** \`level\`, \`lvl\`, \`ranks\``,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
