import type { GuildMember } from 'discord.js';

import { addMoney, getBalance, getCooldown, getGuildSettings, setCooldown, subMoney } from '@/economy/db';
import { getMemberBoost } from '@/economy/boost';
import type { CooldownType } from '@/economy/db';

export type CooldownCheck = { ready: true } | { ready: false; remainingMs: number };

export function checkCooldown(lastIso: string | null, cooldownMs: number): CooldownCheck {
  if (!lastIso) return { ready: true };
  const last = new Date(lastIso).getTime();
  if (Number.isNaN(last)) return { ready: true };
  const elapsed = Date.now() - last;
  if (elapsed >= cooldownMs) return { ready: true };
  return { ready: false, remainingMs: cooldownMs - elapsed };
}

export type RewardResult =
  | { ok: true; amount: number; boost: number }
  | { ok: false; remainingMs: number };

async function claimReward(
  member: GuildMember,
  type: CooldownType,
  baseAmount: number,
  cooldownMs: number,
): Promise<RewardResult> {
  const guildId = member.guild.id;
  const userId = member.id;

  const last = await getCooldown(guildId, userId, type);
  const check = checkCooldown(last, cooldownMs);
  if (!check.ready) return { ok: false, remainingMs: check.remainingMs };

  const boost = await getMemberBoost(member);
  const amount = Math.round(baseAmount * boost);

  await addMoney(guildId, userId, amount);
  await setCooldown(guildId, userId, type);

  return { ok: true, amount, boost };
}

export async function claimDaily(member: GuildMember): Promise<RewardResult> {
  const settings = await getGuildSettings(member.guild.id);
  return claimReward(member, 'daily', settings.dailyAmount, settings.dailyCooldownMs);
}

export async function claimWeekly(member: GuildMember): Promise<RewardResult> {
  const settings = await getGuildSettings(member.guild.id);
  return claimReward(member, 'weekly', settings.weeklyAmount, settings.weeklyCooldownMs);
}

export async function claimMonthly(member: GuildMember): Promise<RewardResult> {
  const settings = await getGuildSettings(member.guild.id);
  return claimReward(member, 'monthly', settings.monthlyAmount, settings.monthlyCooldownMs);
}

const WORK_MIN = 50;
const WORK_MAX = 250;

export async function claimWork(member: GuildMember): Promise<RewardResult> {
  const settings = await getGuildSettings(member.guild.id);
  const base = WORK_MIN + Math.floor(Math.random() * (WORK_MAX - WORK_MIN + 1));
  return claimReward(member, 'work', base, settings.workCooldownMs);
}

const ROB_MIN_WALLET = 250;
const ROB_MIN_STEAL = 1;
const ROB_MAX_STEAL = 200;

export type RobResult =
  | { ok: true; amount: number }
  | { ok: false; reason: 'cooldown'; remainingMs: number }
  | { ok: false; reason: 'self_too_poor' | 'target_too_poor' };

export async function attemptRob(robber: GuildMember, target: GuildMember): Promise<RobResult> {
  const guildId = robber.guild.id;
  const settings = await getGuildSettings(guildId);

  const last = await getCooldown(guildId, robber.id, 'rob');
  const check = checkCooldown(last, settings.robCooldownMs);
  if (!check.ready) return { ok: false, reason: 'cooldown', remainingMs: check.remainingMs };

  const robberBalance = await getBalance(guildId, robber.id);
  if (robberBalance.money < ROB_MIN_WALLET) return { ok: false, reason: 'self_too_poor' };

  const targetBalance = await getBalance(guildId, target.id);
  if (targetBalance.money < ROB_MIN_WALLET) return { ok: false, reason: 'target_too_poor' };

  const roll = ROB_MIN_STEAL + Math.floor(Math.random() * (ROB_MAX_STEAL - ROB_MIN_STEAL + 1));
  const amount = Math.min(roll, targetBalance.money);

  await subMoney(guildId, target.id, amount);
  await addMoney(guildId, robber.id, amount);
  await setCooldown(guildId, robber.id, 'rob');

  return { ok: true, amount };
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);

  return parts.join(' ');
}
