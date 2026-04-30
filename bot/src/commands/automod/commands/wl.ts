import { MessageFlags } from 'discord.js';
import { icons } from '@/utils/icons';
import { buildWhitelistListUI } from '@/commands/automod/ui/wl/list/ListUI';
import { buildAutomodWhitelistMainUI } from '@/commands/automod/ui/wl/MainUI';
import { buildWhitelistEmptyUI } from '@/commands/automod/ui/wl/list/EmptyUI';
import { buildWhitelistAddSuccessUI } from '@/commands/automod/ui/wl/add/SuccessUI';
import { buildWhitelistNotFoundUI } from '@/commands/automod/ui/wl/remove/NotFoundUI';
import { buildWhitelistInvalidUsageUI } from '@/commands/automod/ui/wl/InvalidUsageUI';
import { buildWhitelistRemoveSuccessUI } from '@/commands/automod/ui/wl/remove/SuccessUI';
import { buildWhitelistAlreadyExistsUI } from '@/commands/automod/ui/wl/add/AlreadyExistsUI';
import {
  getAutomodRules,
  getAutomodWhitelist,
  isInWhitelist,
  addToAutomodWhitelist,
  removeFromAutomodWhitelist,
  addExemptRoleToAllRules,
  removeExemptRoleFromAllRules,
  syncDiscordAutomodRulesToDB,
} from '@/commands/automod/db/automodDb';

/**
 * Sync role exemptions to all Discord AutoMod rules for the guild.
 */
async function syncExemptRolesToDiscord(guild: any, guildId: string) {
  const rules = await getAutomodRules(guildId);
  for (const rule of rules) {
    if (!rule.discordRuleId) continue;
    await guild.autoModerationRules
      .edit(rule.discordRuleId, { exemptRoles: rule.exemptRoles ?? [] })
      .catch(() => null);
  }
}

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  const guildId = guild.id;
  const sub = interaction.options.getSubcommand();
  const group = interaction.options.getSubcommandGroup(false);

  if (!group) {
    return interaction.reply({
      components: [buildAutomodWhitelistMainUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** USER ADD **/
  if (sub === 'user_add') {
    const user = interaction.options.getUser('user');
    if (!user) {
      return interaction.reply({
        components: [buildWhitelistInvalidUsageUI(interaction.client, interaction.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    if (await isInWhitelist(guildId, 'user', user.id)) {
      return interaction.reply({
        components: [buildWhitelistAlreadyExistsUI(interaction.client, guild, `<@${user.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    await addToAutomodWhitelist(guildId, 'user', user.id);
    return interaction.reply({
      components: [buildWhitelistAddSuccessUI(interaction.client, guild, `<@${user.id}>`, 'user')],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** USER REMOVE **/
  if (sub === 'user_remove') {
    const user = interaction.options.getUser('user');
    if (!user) {
      return interaction.reply({
        components: [buildWhitelistInvalidUsageUI(interaction.client, interaction.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    if (!(await isInWhitelist(guildId, 'user', user.id))) {
      return interaction.reply({
        components: [buildWhitelistNotFoundUI(interaction.client, guild, `<@${user.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    await removeFromAutomodWhitelist(guildId, 'user', user.id);
    return interaction.reply({
      components: [buildWhitelistRemoveSuccessUI(interaction.client, guild, `<@${user.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** ROLE ADD **/
  if (sub === 'role_add') {
    const role = interaction.options.getRole('role');
    if (!role) {
      return interaction.reply({
        components: [buildWhitelistInvalidUsageUI(interaction.client, interaction.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    if (await isInWhitelist(guildId, 'role', role.id)) {
      return interaction.reply({
        components: [buildWhitelistAlreadyExistsUI(interaction.client, guild, `<@&${role.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    await addToAutomodWhitelist(guildId, 'role', role.id);
    await addExemptRoleToAllRules(guildId, role.id);
    await syncExemptRolesToDiscord(guild, guildId);
    return interaction.reply({
      components: [buildWhitelistAddSuccessUI(interaction.client, guild, `<@&${role.id}>`, 'role')],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** ROLE REMOVE **/
  if (sub === 'role_remove') {
    const role = interaction.options.getRole('role');
    if (!role) {
      return interaction.reply({
        components: [buildWhitelistInvalidUsageUI(interaction.client, interaction.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    if (!(await isInWhitelist(guildId, 'role', role.id))) {
      return interaction.reply({
        components: [buildWhitelistNotFoundUI(interaction.client, guild, `<@&${role.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    await removeFromAutomodWhitelist(guildId, 'role', role.id);
    await removeExemptRoleFromAllRules(guildId, role.id);
    await syncExemptRolesToDiscord(guild, guildId);
    return interaction.reply({
      components: [buildWhitelistRemoveSuccessUI(interaction.client, guild, `<@&${role.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** LIST **/
  if (sub === 'list') {
    // Sync Discord changes back to DB first
    await syncDiscordAutomodRulesToDB(guild, guildId);
    
    const wl = await getAutomodWhitelist(guildId);
    const users = wl.filter((e) => e.type === 'user').map((e) => ({ userId: e.targetId }));
    const roles = wl.filter((e) => e.type === 'role').map((e) => ({ roleId: e.targetId }));

    if (users.length === 0 && roles.length === 0) {
      return interaction.reply({
        components: [buildWhitelistEmptyUI(interaction.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    return interaction.reply({
      components: [buildWhitelistListUI(interaction.client, guild, users, roles)],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const guildId = guild.id;
  const sub = args.shift()?.toLowerCase();

  if (!sub) {
    return message.reply({
      components: [buildAutomodWhitelistMainUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** USER ADD **/
  if (sub === 'user_add') {
    const user = message.mentions.users.first();
    if (!user) {
      return message.reply({
        components: [buildWhitelistInvalidUsageUI(message.client, message.author)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    if (await isInWhitelist(guildId, 'user', user.id)) {
      return message.reply({
        components: [buildWhitelistAlreadyExistsUI(message.client, guild, `<@${user.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    await addToAutomodWhitelist(guildId, 'user', user.id);
    return message.reply({
      components: [buildWhitelistAddSuccessUI(message.client, guild, `<@${user.id}>`, 'user')],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** ROLE ADD **/
  if (sub === 'role_add') {
    const role = message.mentions.roles.first();
    if (!role) {
      return message.reply({
        components: [buildWhitelistInvalidUsageUI(message.client, message.author)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    if (await isInWhitelist(guildId, 'role', role.id)) {
      return message.reply({
        components: [buildWhitelistAlreadyExistsUI(message.client, guild, `<@&${role.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    await addToAutomodWhitelist(guildId, 'role', role.id);
    await addExemptRoleToAllRules(guildId, role.id);
    await syncExemptRolesToDiscord(guild, guildId);
    return message.reply({
      components: [buildWhitelistAddSuccessUI(message.client, guild, `<@&${role.id}>`, 'role')],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** USER REMOVE **/
  if (sub === 'user_remove') {
    const user = message.mentions.users.first();
    if (!user) {
      return message.reply({
        components: [buildWhitelistInvalidUsageUI(message.client, message.author)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    if (!(await isInWhitelist(guildId, 'user', user.id))) {
      return message.reply({
        components: [buildWhitelistNotFoundUI(message.client, guild, `<@${user.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    await removeFromAutomodWhitelist(guildId, 'user', user.id);
    return message.reply({
      components: [buildWhitelistRemoveSuccessUI(message.client, guild, `<@${user.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** ROLE REMOVE **/
  if (sub === 'role_remove') {
    const role = message.mentions.roles.first();
    if (!role) {
      return message.reply({
        components: [buildWhitelistInvalidUsageUI(message.client, message.author)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    if (!(await isInWhitelist(guildId, 'role', role.id))) {
      return message.reply({
        components: [buildWhitelistNotFoundUI(message.client, guild, `<@&${role.id}>`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    await removeFromAutomodWhitelist(guildId, 'role', role.id);
    await removeExemptRoleFromAllRules(guildId, role.id);
    await syncExemptRolesToDiscord(guild, guildId);
    return message.reply({
      components: [buildWhitelistRemoveSuccessUI(message.client, guild, `<@&${role.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /** LIST **/
  if (sub === 'list') {
    // Sync Discord changes back to DB first
    await syncDiscordAutomodRulesToDB(guild, guildId);
    
    const wl = await getAutomodWhitelist(guildId);
    const users = wl.filter((e) => e.type === 'user').map((e) => ({ userId: e.targetId }));
    const roles = wl.filter((e) => e.type === 'role').map((e) => ({ roleId: e.targetId }));
    if (users.length === 0 && roles.length === 0) {
      return message.reply({
        components: [buildWhitelistEmptyUI(message.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    return message.reply({
      components: [buildWhitelistListUI(message.client, guild, users, roles)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  return message.reply('Usage: automod wl <user_add|user_remove|role_add|role_remove|list>');
}
