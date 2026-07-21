import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export function buildBalanceUI(
  target: { username: string; id: string },
  money: number,
  bank: number,
) {
  const total = money + bank;

  const content = [
    `${icons.economy} **${target.username}'s Balance**`,
    ``,
    `> **Wallet:** ${money.toLocaleString()} coins`,
    `> **Bank:** ${bank.toLocaleString()} coins`,
    `> **Total:** ${total.toLocaleString()} coins`,
  ].join('\n');

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content),
  );
}
