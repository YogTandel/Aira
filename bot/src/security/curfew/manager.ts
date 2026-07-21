import type { Client, Guild } from 'discord.js';

import { logger } from '@/utils/logger';
import { formatHM } from './constants';
import { getAllEnabledCurfewSettings, upsertCurfewSettings, type CurfewSettings } from './settings';

const POLL_MS = 5 * 60 * 1000;

let interval: ReturnType<typeof setInterval> | null = null;

function minutesOfDay(hour: number, minute: number): number {
  return hour * 60 + minute;
}

function isWithinWindow(nowMinutes: number, startMinutes: number, endMinutes: number): boolean {
  if (startMinutes === endMinutes) return false;
  if (startMinutes < endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  }
  return nowMinutes >= startMinutes || nowMinutes < endMinutes;
}

async function dmOwner(guild: Guild, content: string) {
  try {
    const owner = await guild.fetchOwner();
    await owner.send(content);
  } catch {
    // DMs closed / unreachable — ignore
  }
}

async function stripAdministrator(guild: Guild, settings: CurfewSettings): Promise<string[]> {
  const botMember = guild.members.me;
  const botRoleIds = new Set(botMember?.roles.cache.map((r) => r.id) ?? []);

  const roles = guild.roles.cache.filter((role) => {
    if (role.id === guild.id) return false; // @everyone
    if (!role.permissions.has('Administrator')) return false;
    if (botRoleIds.has(role.id)) return false; // never strip the bot's own role
    if (role.managed && !settings.derankBots) return false; // other bots' integration roles
    return true;
  });

  const changed: string[] = [];
  for (const role of roles.values()) {
    try {
      await role.setPermissions(role.permissions.remove('Administrator'), 'Curfew started');
      changed.push(role.id);
    } catch (err) {
      logger.warn(`[Curfew] failed to strip role ${role.id} in ${guild.id}: ${(err as Error).message}`);
    }
  }

  return changed;
}

async function restoreAdministrator(guild: Guild, roleIds: string[]) {
  for (const roleId of roleIds) {
    try {
      const role = guild.roles.cache.get(roleId) ?? (await guild.roles.fetch(roleId).catch(() => null));
      if (!role) continue;
      await role.setPermissions(role.permissions.add('Administrator'), 'Curfew ended');
    } catch (err) {
      logger.warn(`[Curfew] failed to restore role ${roleId} in ${guild.id}: ${(err as Error).message}`);
    }
  }
}

async function processGuild(client: Client, settings: CurfewSettings) {
  const guild = await client.guilds.fetch(settings.guildId).catch(() => null);
  if (!guild) return;

  const now = new Date();
  const nowMinutes = minutesOfDay(now.getUTCHours(), now.getUTCMinutes());
  const startMinutes = minutesOfDay(settings.startHour, settings.startMinute);
  const endMinutes = minutesOfDay(settings.endHour, settings.endMinute);
  const shouldBeInCurfew = isWithinWindow(nowMinutes, startMinutes, endMinutes);
  const targetState = shouldBeInCurfew ? 'started' : 'ended';

  if (targetState === settings.lastState) return;

  const window = `${formatHM(settings.startHour, settings.startMinute)} → ${formatHM(settings.endHour, settings.endMinute)} UTC`;

  if (targetState === 'started') {
    if (settings.notifyOwner) {
      await dmOwner(guild, `🌙 Curfew has started in **${guild.name}**. Administrator permissions are temporarily removed (${window}).`);
    }
    const changedRoleIds = await stripAdministrator(guild, settings);
    await upsertCurfewSettings(guild.id, { lastState: 'started', changedRoleIds });
    logger.info(`[Curfew] started in ${guild.id} — stripped ${changedRoleIds.length} role(s)`);
  } else {
    await restoreAdministrator(guild, settings.changedRoleIds);
    await upsertCurfewSettings(guild.id, { lastState: 'ended', changedRoleIds: [] });
    if (settings.notifyOwner) {
      await dmOwner(guild, `☀️ Curfew has ended in **${guild.name}**. Administrator permissions have been restored.`);
    }
    logger.info(`[Curfew] ended in ${guild.id} — restored ${settings.changedRoleIds.length} role(s)`);
  }
}

async function tick(client: Client) {
  try {
    const enabledGuilds = await getAllEnabledCurfewSettings();
    for (const settings of enabledGuilds) {
      try {
        await processGuild(client, settings);
      } catch (err) {
        logger.error(`[Curfew] guild ${settings.guildId} failed: ${(err as Error).message}`);
      }
    }
  } catch (err) {
    logger.error(`[Curfew] tick failed: ${(err as Error).message}`);
  }
}

export function initCurfewManager(client: Client) {
  void tick(client);

  if (interval) clearInterval(interval);
  interval = setInterval(() => void tick(client), POLL_MS);

  logger.info('✅ Curfew manager started');
}

export function stopCurfewManager() {
  if (interval) {
    clearInterval(interval);
    interval = null;
  }
}
