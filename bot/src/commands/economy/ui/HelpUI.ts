import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export function buildEconomyHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.economy} **Economy Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `Earn, spend, and manage a virtual currency in this server.`,
              ``,
              `> \`${p}economy balance [user]\` — Check wallet/bank balance`,
              `> \`${p}economy deposit <amount|all>\` — Move coins into the bank`,
              `> \`${p}economy withdraw <amount|all>\` — Move coins out of the bank`,
              `> \`${p}economy pay <member> <amount>\` — Send coins to another member`,
              `> \`${p}economy daily\` / \`weekly\` / \`monthly\` — Claim timed rewards`,
              `> \`${p}economy work\` — Work for a random payout`,
              `> \`${p}economy rob <member>\` — Attempt to steal coins`,
              `> \`${p}economy shop\` — Buy roles with coins`,
              `> \`${p}economy leaderboard\` — Top balances in this server`,
              `> \`${p}economy help\` — Show this help`,
              ``,
              `**Admin:** \`balance-add\`, \`balance-remove\`, \`config\`, \`role add/remove/list\`, \`set-money\`, \`set-cooldown\`, \`reset-user\`, \`reset-guild\``,
              `**Permissions:** Everyone (admin subcommands require Administrator/Manage Server)`,
              `**Aliases:** \`eco\``,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
