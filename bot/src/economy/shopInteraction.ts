import type { StringSelectMenuInteraction } from 'discord.js';

import { addOwnedRole, getBalance, getShopRole, hasOwnedRole, subMoney } from '@/economy/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

import { ECONOMY_SHOP_SELECT_ID } from '@/economy/ui/buildShopUI';

export async function handleEconomyShopSelect(
  interaction: StringSelectMenuInteraction,
): Promise<boolean> {
  if (interaction.customId !== ECONOMY_SHOP_SELECT_ID) return false;
  if (!interaction.guild) return true;

  const roleId = interaction.values[0]!;
  const guildId = interaction.guild.id;
  const userId = interaction.user.id;

  const shopRole = await getShopRole(guildId, roleId);
  if (!shopRole) {
    await interaction.reply(buildSimpleReply(`${icons.cross} That role is no longer for sale.`, true));
    return true;
  }

  if (await hasOwnedRole(guildId, userId, roleId)) {
    await interaction.reply(buildSimpleReply(`${icons.info} You already own this role.`, true));
    return true;
  }

  const balance = await getBalance(guildId, userId);
  if (balance.money < shopRole.price) {
    await interaction.reply(
      buildSimpleReply(
        `${icons.cross} You need **${shopRole.price.toLocaleString()}** coins in your wallet to buy this role. You have **${balance.money.toLocaleString()}**.`,
        true,
      ),
    );
    return true;
  }

  const member = interaction.member;
  if (!member || typeof (member as any).roles === 'undefined') {
    await interaction.reply(buildSimpleReply(`${icons.cross} Unable to resolve your member data.`, true));
    return true;
  }

  try {
    await (member as any).roles.add(roleId);
  } catch {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Failed to assign the role. Check my role position/permissions.`, true),
    );
    return true;
  }

  await subMoney(guildId, userId, shopRole.price);
  await addOwnedRole(guildId, userId, roleId);

  await interaction.reply(
    buildSimpleReply(
      `${icons.tick} Purchased <@&${roleId}> for **${shopRole.price.toLocaleString()}** coins!`,
      true,
    ),
  );
  return true;
}
