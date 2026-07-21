import {
  ActionRowBuilder,
  ContainerBuilder,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export const ECONOMY_SHOP_SELECT_ID = 'economy_shop_buy';

export type ShopRoleEntry = { roleId: string; roleName: string; price: number; boost: number };

export function buildShopUI(roles: ShopRoleEntry[], ownedRoleIds: string[]) {
  if (!roles.length) {
    return new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `${icons.economy} **Role Shop**\n\n> No roles are for sale in this server yet.`,
      ),
    );
  }

  const lines = roles
    .map((r) => {
      const owned = ownedRoleIds.includes(r.roleId) ? ' *(owned)*' : '';
      const boostText = r.boost > 1 ? ` — **${r.boost}x** boost` : '';
      return `> <@&${r.roleId}> — **${r.price.toLocaleString()}** coins${boostText}${owned}`;
    })
    .join('\n');

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`${icons.economy} **Role Shop**`, ``, lines, ``, `Select a role below to purchase it.`].join(
        '\n',
      ),
    ),
  );

  const menu = new StringSelectMenuBuilder()
    .setCustomId(ECONOMY_SHOP_SELECT_ID)
    .setPlaceholder('Select a role to buy…')
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      roles.slice(0, 25).map((r) => ({
        label: r.roleName.slice(0, 100),
        value: r.roleId,
        description: `${r.price.toLocaleString()} coins${r.boost > 1 ? ` · ${r.boost}x boost` : ''}`,
      })),
    );

  container.addActionRowComponents(
    new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu),
  );

  return container;
}
