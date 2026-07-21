import {
  AttachmentBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  PermissionFlagsBits,
  TextDisplayBuilder,
} from 'discord.js';

import { buildEconomyHelpUI } from '@/commands/economy/ui/HelpUI';
import { getMemberBoost } from '@/economy/boost';
import {
  addMoney,
  addBank,
  getBalance,
  getGuildSettings,
  getLeaderboard,
  listOwnedRoleIds,
  listShopRoles,
  removeShopRole,
  resetGuild,
  resetUser,
  setGuildSettings,
  subBank,
  subMoney,
  upsertShopRole,
} from '@/economy/db';
import { renderEconomyLeaderboardCard, type EconomyPodiumUser } from '@/economy/renderLeaderboardCard';
import { attemptRob, claimDaily, claimMonthly, claimWeekly, claimWork, formatDuration } from '@/economy/rewards';
import { buildBalanceUI } from '@/economy/ui/buildBalanceUI';
import { buildLeaderboardLines, buildLeaderboardUI } from '@/economy/ui/buildLeaderboardUI';
import { buildShopUI } from '@/economy/ui/buildShopUI';
import { buildSimpleReply, wrapV2 } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

const ECONOMY_LEADERBOARD_FILENAME = 'economy-leaderboard.png';

function requireAdmin(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return buildSimpleReply(`${icons.cross} You need **Administrator** permission.`, true);
  }
  return null;
}

function requireManageGuild(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return buildSimpleReply(`${icons.cross} You need **Manage Server** permission.`, true);
  }
  return null;
}

async function requireEnabled(interaction: any) {
  const settings = await getGuildSettings(interaction.guildId);
  if (settings.disabled) {
    return buildSimpleReply(
      `${icons.cross} The economy system is disabled in this server.`,
      true,
    );
  }
  return null;
}

/* ── HELP ─────────────────────────────────────────────────────────────── */

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildEconomyHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildEconomyHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/* ── BALANCE / WALLET ─────────────────────────────────────────────────── */

export async function executeBalance(interaction: any) {
  const target = interaction.options.getUser('user') ?? interaction.user;
  const row = await getBalance(interaction.guildId, target.id);

  return interaction.reply(wrapV2(buildBalanceUI(target, row.money, row.bank), false));
}

export async function executePrefixBalance(message: any, args: string[]) {
  const target = message.mentions.users.first() ?? message.author;
  const row = await getBalance(message.guildId, target.id);

  return message.reply(wrapV2(buildBalanceUI(target, row.money, row.bank), false));
}

function parseAmount(raw: string, available: number): number | null {
  if (raw.toLowerCase() === 'all') return available;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

export async function executeDeposit(interaction: any) {
  const denied = await requireEnabled(interaction);
  if (denied) return interaction.reply(denied);

  const row = await getBalance(interaction.guildId, interaction.user.id);
  const amount = parseAmount(interaction.options.getString('amount', true), row.money);

  if (amount === null || amount <= 0) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Enter a valid amount or "all".`, true));
  }
  if (amount > row.money) {
    return interaction.reply(buildSimpleReply(`${icons.cross} You don't have that much in your wallet.`, true));
  }

  await subMoney(interaction.guildId, interaction.user.id, amount);
  await addBank(interaction.guildId, interaction.user.id, amount);

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Deposited **${amount.toLocaleString()}** coins into your bank.`, true),
  );
}

export async function executeWithdraw(interaction: any) {
  const denied = await requireEnabled(interaction);
  if (denied) return interaction.reply(denied);

  const row = await getBalance(interaction.guildId, interaction.user.id);
  const amount = parseAmount(interaction.options.getString('amount', true), row.bank);

  if (amount === null || amount <= 0) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Enter a valid amount or "all".`, true));
  }
  if (amount > row.bank) {
    return interaction.reply(buildSimpleReply(`${icons.cross} You don't have that much in your bank.`, true));
  }

  await subBank(interaction.guildId, interaction.user.id, amount);
  await addMoney(interaction.guildId, interaction.user.id, amount);

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Withdrew **${amount.toLocaleString()}** coins to your wallet.`, true),
  );
}

export async function executePay(interaction: any) {
  const denied = await requireEnabled(interaction);
  if (denied) return interaction.reply(denied);

  const target = interaction.options.getUser('member', true);
  const amount = interaction.options.getInteger('amount', true);

  if (target.id === interaction.user.id) {
    return interaction.reply(buildSimpleReply(`${icons.cross} You can't pay yourself.`, true));
  }
  if (target.bot) {
    return interaction.reply(buildSimpleReply(`${icons.cross} You can't pay a bot.`, true));
  }

  const sender = await getBalance(interaction.guildId, interaction.user.id);
  if (sender.money < amount) {
    return interaction.reply(buildSimpleReply(`${icons.cross} You don't have enough coins in your wallet.`, true));
  }

  await subMoney(interaction.guildId, interaction.user.id, amount);
  await addMoney(interaction.guildId, target.id, amount);

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Sent **${amount.toLocaleString()}** coins to ${target}.`, false),
  );
}

/* ── REWARDS ──────────────────────────────────────────────────────────── */

export async function executeDaily(interaction: any) {
  const denied = await requireEnabled(interaction);
  if (denied) return interaction.reply(denied);

  const result = await claimDaily(interaction.member);
  if (!result.ok) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Come back in **${formatDuration(result.remainingMs)}** to claim your daily reward.`,
        true,
      ),
    );
  }

  return interaction.reply(
    buildSimpleReply(`${icons.tick} You claimed your daily reward of **${result.amount.toLocaleString()}** coins!`, false),
  );
}

export async function executePrefixDaily(message: any) {
  const result = await claimDaily(message.member);
  if (!result.ok) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Come back in **${formatDuration(result.remainingMs)}** to claim your daily reward.`,
        false,
      ),
    );
  }

  return message.reply(
    buildSimpleReply(`${icons.tick} You claimed your daily reward of **${result.amount.toLocaleString()}** coins!`, false),
  );
}

export async function executeWeekly(interaction: any) {
  const denied = await requireEnabled(interaction);
  if (denied) return interaction.reply(denied);

  const result = await claimWeekly(interaction.member);
  if (!result.ok) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Come back in **${formatDuration(result.remainingMs)}** to claim your weekly reward.`,
        true,
      ),
    );
  }

  return interaction.reply(
    buildSimpleReply(`${icons.tick} You claimed your weekly reward of **${result.amount.toLocaleString()}** coins!`, false),
  );
}

export async function executePrefixWeekly(message: any) {
  const result = await claimWeekly(message.member);
  if (!result.ok) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Come back in **${formatDuration(result.remainingMs)}** to claim your weekly reward.`,
        false,
      ),
    );
  }

  return message.reply(
    buildSimpleReply(`${icons.tick} You claimed your weekly reward of **${result.amount.toLocaleString()}** coins!`, false),
  );
}

export async function executeMonthly(interaction: any) {
  const denied = await requireEnabled(interaction);
  if (denied) return interaction.reply(denied);

  const result = await claimMonthly(interaction.member);
  if (!result.ok) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Come back in **${formatDuration(result.remainingMs)}** to claim your monthly reward.`,
        true,
      ),
    );
  }

  return interaction.reply(
    buildSimpleReply(`${icons.tick} You claimed your monthly reward of **${result.amount.toLocaleString()}** coins!`, false),
  );
}

export async function executePrefixMonthly(message: any) {
  const result = await claimMonthly(message.member);
  if (!result.ok) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Come back in **${formatDuration(result.remainingMs)}** to claim your monthly reward.`,
        false,
      ),
    );
  }

  return message.reply(
    buildSimpleReply(`${icons.tick} You claimed your monthly reward of **${result.amount.toLocaleString()}** coins!`, false),
  );
}

export async function executeWork(interaction: any) {
  const denied = await requireEnabled(interaction);
  if (denied) return interaction.reply(denied);

  const result = await claimWork(interaction.member);
  if (!result.ok) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} You're tired. Rest for **${formatDuration(result.remainingMs)}** before working again.`,
        true,
      ),
    );
  }

  return interaction.reply(
    buildSimpleReply(`${icons.tick} You worked and earned **${result.amount.toLocaleString()}** coins!`, false),
  );
}

export async function executePrefixWork(message: any) {
  const result = await claimWork(message.member);
  if (!result.ok) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} You're tired. Rest for **${formatDuration(result.remainingMs)}** before working again.`,
        false,
      ),
    );
  }

  return message.reply(
    buildSimpleReply(`${icons.tick} You worked and earned **${result.amount.toLocaleString()}** coins!`, false),
  );
}

export async function executeRob(interaction: any) {
  const denied = await requireEnabled(interaction);
  if (denied) return interaction.reply(denied);

  const targetUser = interaction.options.getUser('member', true);
  if (targetUser.id === interaction.user.id) {
    return interaction.reply(buildSimpleReply(`${icons.cross} You can't rob yourself.`, true));
  }
  if (targetUser.bot) {
    return interaction.reply(buildSimpleReply(`${icons.cross} You can't rob a bot.`, true));
  }

  const targetMember = interaction.options.getMember('member') ?? (await interaction.guild.members.fetch(targetUser.id).catch(() => null));
  if (!targetMember) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Unable to find that member.`, true));
  }

  const result = await attemptRob(interaction.member, targetMember);

  if (!result.ok) {
    if (result.reason === 'cooldown') {
      return interaction.reply(
        buildSimpleReply(
          `${icons.cross} You must wait **${formatDuration(result.remainingMs)}** before robbing again.`,
          true,
        ),
      );
    }
    if (result.reason === 'self_too_poor') {
      return interaction.reply(buildSimpleReply(`${icons.cross} You need at least **250** coins in your wallet to attempt a robbery.`, true));
    }
    return interaction.reply(buildSimpleReply(`${icons.cross} ${targetUser.username} doesn't have enough coins to rob.`, true));
  }

  return interaction.reply(
    buildSimpleReply(`${icons.tick} You robbed **${result.amount.toLocaleString()}** coins from ${targetUser}!`, false),
  );
}

/* ── SHOP / LEADERBOARD ───────────────────────────────────────────────── */

export async function executeShop(interaction: any) {
  const shopRoles = await listShopRoles(interaction.guildId);
  const ownedRoleIds = await listOwnedRoleIds(interaction.guildId, interaction.user.id);

  const entries = shopRoles.map((r) => {
    const role = interaction.guild?.roles.cache.get(r.roleId);
    return { roleId: r.roleId, roleName: role?.name ?? r.roleId, price: r.price, boost: r.boost };
  });

  return interaction.reply(wrapV2(buildShopUI(entries, ownedRoleIds), true));
}

async function buildEconomyLeaderboardPayload(
  client: any,
  guildName: string,
  rows: { userId: string; money: number; bank: number }[],
) {
  if (!rows.length) {
    return wrapV2(buildLeaderboardUI([]), false);
  }

  const top3 = await Promise.all(
    rows.slice(0, 3).map(async (row): Promise<EconomyPodiumUser | null> => {
      try {
        const user = await client.users.fetch(row.userId);
        return {
          username: user.globalName ?? user.username,
          avatarURL: user.displayAvatarURL({ extension: 'png', size: 128 }),
          total: row.money + row.bank,
        };
      } catch {
        return null;
      }
    }),
  );
  while (top3.length < 3) top3.push(null);

  const buffer = await renderEconomyLeaderboardCard(guildName, top3);
  const attachment = new AttachmentBuilder(buffer, { name: ECONOMY_LEADERBOARD_FILENAME });

  const container = new ContainerBuilder().addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems(
      new MediaGalleryItemBuilder().setURL(`attachment://${ECONOMY_LEADERBOARD_FILENAME}`),
    ),
  );

  const rest = rows.slice(3);
  if (rest.length) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(buildLeaderboardLines(rest, 4)),
    );
  }

  return { components: [container], files: [attachment], flags: MessageFlags.IsComponentsV2 };
}

export async function executeLeaderboard(interaction: any) {
  const rows = await getLeaderboard(interaction.guildId, 10);
  const payload = await buildEconomyLeaderboardPayload(
    interaction.client,
    interaction.guild?.name ?? 'Server',
    rows,
  );

  return interaction.reply(payload);
}

export async function executePrefixLeaderboard(message: any) {
  const rows = await getLeaderboard(message.guildId, 10);
  const payload = await buildEconomyLeaderboardPayload(
    message.client,
    message.guild?.name ?? 'Server',
    rows,
  );

  return message.reply(payload);
}

/* ── ADMIN ────────────────────────────────────────────────────────────── */

export async function executeBalanceAdd(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const member = interaction.options.getUser('member', true);
  const amount = interaction.options.getInteger('amount', true);

  await addMoney(interaction.guildId, member.id, amount);
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Added **${amount.toLocaleString()}** coins to ${member}'s wallet.`, false),
  );
}

export async function executeBalanceRemove(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const member = interaction.options.getUser('member', true);
  const amount = interaction.options.getInteger('amount', true);

  await subMoney(interaction.guildId, member.id, amount);
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Removed **${amount.toLocaleString()}** coins from ${member}'s wallet.`, false),
  );
}

export async function executeConfig(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const enabled = interaction.options.getBoolean('enabled', true);
  await setGuildSettings(interaction.guildId, { disabled: !enabled });

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Economy system is now **${enabled ? 'enabled' : 'disabled'}**.`, false),
  );
}

export async function executeRoleAdd(interaction: any) {
  const denied = requireManageGuild(interaction);
  if (denied) return interaction.reply(denied);

  const role = interaction.options.getRole('role', true);
  const price = interaction.options.getInteger('price', true);
  const boost = interaction.options.getInteger('boost') ?? 1;

  await upsertShopRole(interaction.guildId, role.id, price, boost);
  return interaction.reply(
    buildSimpleReply(
      `${icons.tick} Added ${role} to the shop for **${price.toLocaleString()}** coins${boost > 1 ? ` (**${boost}x** boost)` : ''}.`,
      false,
    ),
  );
}

export async function executeRoleRemove(interaction: any) {
  const denied = requireManageGuild(interaction);
  if (denied) return interaction.reply(denied);

  const role = interaction.options.getRole('role', true);
  const removed = await removeShopRole(interaction.guildId, role.id);

  if (!removed) {
    return interaction.reply(buildSimpleReply(`${icons.cross} That role isn't in the shop.`, true));
  }

  return interaction.reply(buildSimpleReply(`${icons.tick} Removed ${role} from the shop.`, false));
}

export async function executeRoleList(interaction: any) {
  const roles = await listShopRoles(interaction.guildId);

  if (!roles.length) {
    return interaction.reply(buildSimpleReply(`${icons.info} No roles are for sale in this server yet.`, true));
  }

  const lines = roles.map(
    (r) => `> <@&${r.roleId}> — **${r.price.toLocaleString()}** coins${r.boost > 1 ? ` — **${r.boost}x** boost` : ''}`,
  );

  return interaction.reply(
    buildSimpleReply(`${icons.economy} **Role Shop**\n\n${lines.join('\n')}`, true),
  );
}

export async function executeSetMoney(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const type = interaction.options.getString('type', true) as 'daily' | 'weekly' | 'monthly';
  const amount = interaction.options.getInteger('amount', true);

  const key = `${type}Amount` as 'dailyAmount' | 'weeklyAmount' | 'monthlyAmount';
  await setGuildSettings(interaction.guildId, { [key]: amount } as any);

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Set **${type}** reward to **${amount.toLocaleString()}** coins.`, false),
  );
}

export async function executeSetCooldown(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const type = interaction.options.getString('type', true) as 'rob' | 'work';
  const ms = interaction.options.getInteger('ms', true);

  const key = `${type}CooldownMs` as 'robCooldownMs' | 'workCooldownMs';
  await setGuildSettings(interaction.guildId, { [key]: ms } as any);

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Set **${type}** cooldown to **${formatDuration(ms)}**.`, false),
  );
}

export async function executeResetUser(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const member = interaction.options.getUser('member', true);
  await resetUser(interaction.guildId, member.id);

  return interaction.reply(buildSimpleReply(`${icons.tick} Reset economy data for ${member}.`, false));
}

export async function executeResetGuild(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const confirm = interaction.options.getBoolean('confirm', true);
  if (!confirm) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Set \`confirm\` to true to reset all economy data.`, true));
  }

  const count = await resetGuild(interaction.guildId);
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Reset economy data for this server (${count} member records removed).`, false),
  );
}
